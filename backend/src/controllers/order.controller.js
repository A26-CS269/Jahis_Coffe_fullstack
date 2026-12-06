import crypto from 'node:crypto';
import { query, withTransaction } from '../config/db.js';

function generateOrderCode() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `KK-${timestamp}-${suffix}`;
}

export async function createOrder(req, res) {
  const { customer_name, table_number, notes, payment_method, items } = req.body;
  const userId = req.user?.id || null;

  const order = await withTransaction(async (client) => {
    const productIds = items.map((item) => item.product_id);
    const productsResult = await client.query(
      'SELECT id, name, price, is_available FROM products WHERE id = ANY($1::uuid[])',
      [productIds]
    );

    const productMap = new Map(productsResult.rows.map((p) => [p.id, p]));

    let totalAmount = 0;
    const normalizedItems = items.map((item) => {
      const product = productMap.get(item.product_id);
      if (!product || !product.is_available) {
        throw Object.assign(
          new Error(`Menu tidak tersedia atau tidak ditemukan (${item.product_id})`),
          { statusCode: 400 }
        );
      }
      const subtotal = product.price * item.quantity;
      totalAmount += subtotal;
      return {
        product_id: product.id,
        product_name: product.name,
        unit_price: product.price,
        quantity: item.quantity,
        subtotal,
      };
    });

    const orderCode = generateOrderCode();
    const initialStatus =
      payment_method === 'cashier' ? 'preparing' : 'pending_payment';

    const orderInsert = await client.query(
      `INSERT INTO orders (
        order_code, user_id, customer_name, table_number, notes, total_amount, status, payment_method
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        orderCode,
        userId,
        customer_name,
        table_number,
        notes || '',
        totalAmount,
        initialStatus,
        payment_method,
      ]
    );

    const createdOrder = orderInsert.rows[0];

    for (const item of normalizedItems) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          createdOrder.id,
          item.product_id,
          item.product_name,
          item.unit_price,
          item.quantity,
          item.subtotal,
        ]
      );
    }

    return { ...createdOrder, items: normalizedItems };
  });

  res.setHeader('Cache-Control', 'no-store');
  return res.status(201).json({
    success: true,
    message: 'Pesanan berhasil dibuat',
    data: order,
  });
}

export async function listOrders(req, res) {
  const { codes, status } = req.query;
  const isStaff = req.user && ['cashier', 'admin'].includes(req.user.role);

  const conditions = [];
  const params = [];

  if (isStaff) {
    if (status) {
      params.push(status);
      conditions.push(`o.status = $${params.length}`);
    }
  } else if (req.user) {
    params.push(req.user.id);
    conditions.push(`o.user_id = $${params.length}`);
  } else if (codes) {
    const codeList = codes
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .slice(0, 20);
    if (codeList.length === 0) {
      return res.json({ success: true, data: [] });
    }
    params.push(codeList);
    conditions.push(`o.order_code = ANY($${params.length}::varchar[])`);
  } else {
    return res.json({ success: true, data: [] });
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const result = await query(
    `SELECT
      o.*,
      p.status AS payment_status,
      p.snap_token,
      p.snap_redirect_url,
      p.midtrans_order_id,
      p.paid_at,
      COALESCE(
        json_agg(
          json_build_object(
            'id', oi.id,
            'product_id', oi.product_id,
            'product_name', oi.product_name,
            'unit_price', oi.unit_price,
            'quantity', oi.quantity,
            'subtotal', oi.subtotal
          )
        ) FILTER (WHERE oi.id IS NOT NULL),
        '[]'::json
      ) AS items
    FROM orders o
    LEFT JOIN payments p ON p.order_id = o.id
    LEFT JOIN order_items oi ON oi.order_id = o.id
    ${whereClause}
    GROUP BY o.id, p.id
    ORDER BY o.created_at DESC
    LIMIT 50`,
    params
  );

  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    data: result.rows,
  });
}

const ALLOWED_STATUS_TRANSITIONS = {
  pending_payment: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export async function updateOrderStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;

  const existingResult = await query('SELECT id, status FROM orders WHERE id = $1', [
    id,
  ]);
  if (existingResult.rowCount === 0) {
    return res.status(404).json({
      success: false,
      message: 'Pesanan tidak ditemukan',
    });
  }

  const currentStatus = existingResult.rows[0].status;
  if (currentStatus === status) {
    return res.json({
      success: true,
      message: 'Status pesanan sudah sesuai',
      data: existingResult.rows[0],
    });
  }

  const allowedNext = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
  if (!allowedNext.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Status tidak dapat diubah dari "${currentStatus}" ke "${status}"`,
    });
  }

  const result = await query(
    `UPDATE orders
     SET status = $1, updated_at = now()
     WHERE id = $2
     RETURNING *`,
    [status, id]
  );

  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    message: 'Status pesanan diperbarui',
    data: result.rows[0],
  });
}
