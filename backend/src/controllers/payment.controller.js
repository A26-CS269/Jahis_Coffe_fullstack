import { query, withTransaction } from '../config/db.js';
import {
  createSnapTransaction,
  fetchTransactionStatus,
  mapMidtransStatus,
  verifyWebhookSignature,
} from '../config/midtrans.js';

export async function createSnap(req, res) {
  const { order_id } = req.body;

  const orderResult = await query(
    `SELECT o.*, u.email AS user_email
     FROM orders o
     LEFT JOIN users u ON u.id = o.user_id
     WHERE o.id = $1`,
    [order_id]
  );

  if (orderResult.rowCount === 0) {
    return res.status(404).json({
      success: false,
      message: 'Pesanan tidak ditemukan',
    });
  }

  const order = orderResult.rows[0];
  const isStaff = req.user && ['cashier', 'admin'].includes(req.user.role);
  if (order.user_id && req.user && order.user_id !== req.user.id && !isStaff) {
    return res.status(403).json({
      success: false,
      message: 'Anda tidak memiliki akses ke pesanan ini',
    });
  }

  if (order.payment_method !== 'qris') {
    return res.status(400).json({
      success: false,
      message: 'Pesanan ini menggunakan metode bayar di kasir',
    });
  }

  const existingPayment = await query(
    'SELECT * FROM payments WHERE order_id = $1',
    [order.id]
  );

  if (existingPayment.rowCount > 0 && existingPayment.rows[0].snap_token) {
    const payment = existingPayment.rows[0];
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      success: true,
      data: {
        snap_token: payment.snap_token,
        redirect_url: payment.snap_redirect_url,
        midtrans_order_id: payment.midtrans_order_id,
        status: payment.status,
      },
    });
  }

  const itemsResult = await query(
    'SELECT product_id, product_name, unit_price, quantity FROM order_items WHERE order_id = $1',
    [order.id]
  );

  const midtransOrderId = order.order_code;
  const snap = await createSnapTransaction({
    orderId: midtransOrderId,
    grossAmount: order.total_amount,
    customerName: order.customer_name,
    customerEmail: order.user_email,
    items: itemsResult.rows,
  });

  await query(
    `INSERT INTO payments (
      order_id, midtrans_order_id, snap_token, snap_redirect_url, gross_amount, status
    ) VALUES ($1, $2, $3, $4, $5, 'pending')
    ON CONFLICT (order_id) DO UPDATE SET
      snap_token = EXCLUDED.snap_token,
      snap_redirect_url = EXCLUDED.snap_redirect_url,
      updated_at = now()`,
    [order.id, midtransOrderId, snap.token, snap.redirect_url, order.total_amount]
  );

  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    data: {
      snap_token: snap.token,
      redirect_url: snap.redirect_url,
      midtrans_order_id: midtransOrderId,
      status: 'pending',
    },
  });
}

async function applyPaymentStatusUpdate({
  midtransOrderId,
  mappedStatus,
  transactionId,
  paymentType,
  rawPayload,
}) {
  return withTransaction(async (client) => {
    const paymentRes = await client.query(
      'SELECT * FROM payments WHERE midtrans_order_id = $1 FOR UPDATE',
      [midtransOrderId]
    );

    if (paymentRes.rowCount === 0) {
      return null;
    }

    const payment = paymentRes.rows[0];
    const paidAt = mappedStatus === 'settlement' ? new Date() : payment.paid_at;

    const updatedPayment = await client.query(
      `UPDATE payments
       SET status = $1,
           transaction_id = COALESCE($2, transaction_id),
           payment_type = COALESCE($3, payment_type),
           raw_notification = $4,
           paid_at = $5,
           updated_at = now()
       WHERE id = $6
       RETURNING *`,
      [
        mappedStatus,
        transactionId || null,
        paymentType || null,
        JSON.stringify(rawPayload),
        paidAt,
        payment.id,
      ]
    );

    let nextOrderStatus = null;
    if (mappedStatus === 'settlement') {
      nextOrderStatus = 'preparing';
    } else if (['expire', 'cancel', 'deny', 'failure'].includes(mappedStatus)) {
      nextOrderStatus = 'cancelled';
    }

    let updatedOrder = null;
    if (nextOrderStatus) {
      const orderRes = await client.query(
        `UPDATE orders
         SET status = CASE WHEN status = 'pending_payment' THEN $1::order_status ELSE status END,
             updated_at = now()
         WHERE id = $2
         RETURNING *`,
        [nextOrderStatus, payment.order_id]
      );
      updatedOrder = orderRes.rows[0];
    }

    return {
      payment: updatedPayment.rows[0],
      order: updatedOrder,
    };
  });
}

export async function handleWebhook(req, res) {
  const payload = req.body;

  const isValid = verifyWebhookSignature({
    order_id: payload.order_id,
    status_code: payload.status_code,
    gross_amount: payload.gross_amount,
    signature_key: payload.signature_key,
  });

  if (!isValid) {
    return res.status(403).json({
      success: false,
      message: 'Signature key Midtrans tidak valid (SHA-512 mismatch)',
    });
  }

  const mappedStatus = mapMidtransStatus(
    payload.transaction_status,
    payload.fraud_status
  );

  const updated = await applyPaymentStatusUpdate({
    midtransOrderId: payload.order_id,
    mappedStatus,
    transactionId: payload.transaction_id,
    paymentType: payload.payment_type,
    rawPayload: payload,
  });

  if (!updated) {
    return res.status(404).json({
      success: false,
      message: 'Transaksi tidak ditemukan',
    });
  }

  return res.json({
    success: true,
    message: 'Webhook berhasil diproses',
  });
}

export async function syncPaymentStatus(req, res) {
  const { orderId } = req.params;

  const paymentRes = await query(
    `SELECT p.*, o.order_code, o.user_id
     FROM payments p
     JOIN orders o ON o.id = p.order_id
     WHERE o.id = $1`,
    [orderId]
  );

  if (paymentRes.rowCount === 0) {
    return res.status(404).json({
      success: false,
      message: 'Data pembayaran Midtrans belum dibuat untuk pesanan ini',
    });
  }

  const payment = paymentRes.rows[0];
  const isStaff = req.user && ['cashier', 'admin'].includes(req.user.role);
  if (payment.user_id && req.user && payment.user_id !== req.user.id && !isStaff) {
    return res.status(403).json({
      success: false,
      message: 'Anda tidak memiliki akses ke status pembayaran pesanan ini',
    });
  }
  const midtransData = await fetchTransactionStatus(payment.midtrans_order_id);

  if (midtransData.status_code === '404') {
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      success: true,
      message: 'Transaksi belum diselesaikan di Midtrans (menunggu scan QRIS)',
      data: {
        payment_status: payment.status,
        midtrans_status: 'not_found_yet',
      },
    });
  }

  const mappedStatus = mapMidtransStatus(
    midtransData.transaction_status,
    midtransData.fraud_status
  );

  const updated = await applyPaymentStatusUpdate({
    midtransOrderId: payment.midtrans_order_id,
    mappedStatus,
    transactionId: midtransData.transaction_id,
    paymentType: midtransData.payment_type,
    rawPayload: midtransData,
  });

  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    message: 'Status pembayaran berhasil disinkronkan dari Midtrans',
    data: {
      payment_status: updated?.payment?.status || mappedStatus,
      order_status: updated?.order?.status || null,
    },
  });
}
