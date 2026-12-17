import crypto from 'node:crypto';
import { query, withTransaction } from '../config/db.js';

function generateOrderCode() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `KK-${timestamp}-${suffix}`;
}

export async function createOrder(req, res) {
  const { customer_name, notes, payment_method, cash_received, items } =
    req.body;
  const userId = req.user.id;
  const isStaff = ['cashier', 'admin'].includes(req.user.role);

  if (!isStaff && payment_method !== 'qris') {
    return res.status(403).json({
      success: false,
      message:
        'Pesanan mandiri hanya mendukung pembayaran QRIS. Untuk bayar tunai (cash), silakan pesan langsung melalui kasir.',
    });
  }

  const resolvedCustomerName = (customer_name || req.user.name || '').trim();
  if (!resolvedCustomerName) {
    return res.status(400).json({
      success: false,
      message: 'Nama pemesan wajib diisi',
    });
  }
  const resolvedPickupLabel = 'Ambil Mandiri';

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
        resolvedCustomerName,
        resolvedPickupLabel,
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

    let resolvedCashReceived = null;
    let resolvedChangeAmount = null;

    if (payment_method === 'cashier') {
      const numericCash =
        typeof cash_received === 'number' && cash_received >= totalAmount
          ? cash_received
          : null;
      resolvedCashReceived = numericCash;
      resolvedChangeAmount =
        numericCash !== null ? numericCash - totalAmount : null;

      const cashMeta = {
        mode: 'cash',
        ...(numericCash !== null
          ? {
              cash_received: resolvedCashReceived,
              change_amount: resolvedChangeAmount,
            }
          : {}),
      };

      await client.query(
        `INSERT INTO payments (
           order_id, midtrans_order_id, payment_type, gross_amount, status, raw_notification, paid_at
         ) VALUES ($1, $2, 'cash', $3, 'settlement', $4::jsonb, now())
         ON CONFLICT (order_id) DO NOTHING`,
        [
          createdOrder.id,
          `CASH-${orderCode}`,
          totalAmount,
          JSON.stringify(cashMeta),
        ]
      );
    }

    return {
      ...createdOrder,
      cash_received: resolvedCashReceived,
      change_amount: resolvedChangeAmount,
      items: normalizedItems,
    };
  });

  res.setHeader('Cache-Control', 'no-store');
  return res.status(201).json({
    success: true,
    message: 'Pesanan berhasil dibuat',
    data: order,
  });
}

export async function listOrders(req, res) {
  const { status } = req.query;
  const isStaff = ['cashier', 'admin'].includes(req.user.role);

  const conditions = [];
  const params = [];

  if (!isStaff) {
    params.push(req.user.id);
    conditions.push(`o.user_id = $${params.length}`);
  }

  if (status) {
    params.push(status);
    conditions.push(`o.status = $${params.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const result = await query(
    `SELECT
      o.*,
      p.status AS payment_status,
      p.payment_type,
      p.snap_token,
      p.snap_redirect_url,
      p.midtrans_order_id,
      p.paid_at,
      COALESCE((p.raw_notification->>'customer_confirmed')::boolean, false) AS customer_confirmed_payment,
      p.raw_notification->>'proof_image_url' AS payment_proof_url,
      (p.raw_notification->>'cash_received')::int AS cash_received,
      (p.raw_notification->>'change_amount')::int AS change_amount,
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

  const outcome = await withTransaction(async (client) => {
    const existingResult = await client.query(
      'SELECT id, order_code, total_amount, status, payment_method FROM orders WHERE id = $1 FOR UPDATE',
      [id]
    );
    if (existingResult.rowCount === 0) {
      return { notFound: true };
    }

    const existingOrder = existingResult.rows[0];
    const currentStatus = existingOrder.status;

    if (currentStatus === status) {
      return { unchanged: true, order: existingOrder };
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
    if (!allowedNext.includes(status)) {
      return {
        invalidTransition: true,
        message: `Status tidak dapat diubah dari "${currentStatus}" ke "${status}"`,
      };
    }

    const result = await client.query(
      `UPDATE orders
       SET status = $1, updated_at = now()
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );

    // Sinkronkan catatan pembayaran QRIS bila kasir mengonfirmasi pembayaran secara langsung
    if (
      currentStatus === 'pending_payment' &&
      status === 'preparing' &&
      existingOrder.payment_method === 'qris'
    ) {
      await client.query(
        `INSERT INTO payments (
           order_id, midtrans_order_id, payment_type, gross_amount, status, paid_at
         ) VALUES ($1, $2, 'static_qris', $3, 'settlement', now())
         ON CONFLICT (order_id) DO UPDATE SET
           status = 'settlement',
           paid_at = COALESCE(payments.paid_at, now()),
           updated_at = now()`,
        [id, `STATIC-${existingOrder.order_code}`, existingOrder.total_amount]
      );
    }

    return { order: result.rows[0] };
  });

  if (outcome.notFound) {
    return res.status(404).json({
      success: false,
      message: 'Pesanan tidak ditemukan',
    });
  }

  if (outcome.invalidTransition) {
    return res.status(400).json({
      success: false,
      message: outcome.message,
    });
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    message: outcome.unchanged
      ? 'Status pesanan sudah sesuai'
      : 'Status pesanan diperbarui',
    data: outcome.order,
  });
}

function getJakartaDateStrings() {
  const now = new Date();
  const dateFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const todayStr = dateFmt.format(now); // YYYY-MM-DD
  return {
    todayStr,
    monthStr: todayStr.slice(0, 7), // YYYY-MM
  };
}

export async function getSalesRecap(req, res) {
  const defaults = getJakartaDateStrings();
  const targetDate = req.query.date || defaults.todayStr;
  const targetMonth = req.query.month || targetDate.slice(0, 7) || defaults.monthStr;

  const summarySql = `
    WITH scoped AS (
      SELECT
        o.*,
        (o.created_at AT TIME ZONE 'Asia/Jakarta')::date AS wib_date,
        to_char(o.created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS wib_month
      FROM orders o
    )
    SELECT
      -- Hari ini
      COUNT(*) FILTER (WHERE wib_date = $1::date AND status IN ('preparing', 'ready', 'completed'))::int AS today_confirmed_orders,
      COUNT(*) FILTER (WHERE wib_date = $1::date AND status = 'completed')::int AS today_completed_orders,
      COUNT(*) FILTER (WHERE wib_date = $1::date AND status = 'pending_payment')::int AS today_pending_orders,
      COUNT(*) FILTER (WHERE wib_date = $1::date AND status = 'cancelled')::int AS today_cancelled_orders,
      COALESCE(SUM(total_amount) FILTER (WHERE wib_date = $1::date AND status IN ('preparing', 'ready', 'completed')), 0)::int AS today_revenue,
      COALESCE(SUM(total_amount) FILTER (WHERE wib_date = $1::date AND status IN ('preparing', 'ready', 'completed') AND payment_method = 'qris'), 0)::int AS today_qris_revenue,
      COALESCE(SUM(total_amount) FILTER (WHERE wib_date = $1::date AND status IN ('preparing', 'ready', 'completed') AND payment_method = 'cashier'), 0)::int AS today_cashier_revenue,

      -- Bulan ini
      COUNT(*) FILTER (WHERE wib_month = $2 AND status IN ('preparing', 'ready', 'completed'))::int AS month_confirmed_orders,
      COUNT(*) FILTER (WHERE wib_month = $2 AND status = 'completed')::int AS month_completed_orders,
      COUNT(*) FILTER (WHERE wib_month = $2 AND status = 'pending_payment')::int AS month_pending_orders,
      COUNT(*) FILTER (WHERE wib_month = $2 AND status = 'cancelled')::int AS month_cancelled_orders,
      COALESCE(SUM(total_amount) FILTER (WHERE wib_month = $2 AND status IN ('preparing', 'ready', 'completed')), 0)::int AS month_revenue,
      COALESCE(SUM(total_amount) FILTER (WHERE wib_month = $2 AND status IN ('preparing', 'ready', 'completed') AND payment_method = 'qris'), 0)::int AS month_qris_revenue,
      COALESCE(SUM(total_amount) FILTER (WHERE wib_month = $2 AND status IN ('preparing', 'ready', 'completed') AND payment_method = 'cashier'), 0)::int AS month_cashier_revenue
    FROM scoped
  `;

  const topProductsSql = `
    SELECT
      oi.product_name,
      COALESCE(SUM(oi.quantity), 0)::int AS qty_sold,
      COALESCE(SUM(oi.subtotal), 0)::int AS revenue
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE o.status IN ('preparing', 'ready', 'completed')
      AND to_char(o.created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') = $1
    GROUP BY oi.product_name
    ORDER BY qty_sold DESC, revenue DESC
    LIMIT 10
  `;

  const topProductsTodaySql = `
    SELECT
      oi.product_name,
      COALESCE(SUM(oi.quantity), 0)::int AS qty_sold,
      COALESCE(SUM(oi.subtotal), 0)::int AS revenue
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE o.status IN ('preparing', 'ready', 'completed')
      AND (o.created_at AT TIME ZONE 'Asia/Jakarta')::date = $1::date
    GROUP BY oi.product_name
    ORDER BY qty_sold DESC, revenue DESC
    LIMIT 10
  `;

  const dailyBreakdownSql = `
    SELECT
      to_char(o.created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS date,
      COUNT(*)::int AS orders_count,
      COALESCE(SUM(o.total_amount) FILTER (WHERE o.payment_method = 'qris'), 0)::int AS qris_revenue,
      COALESCE(SUM(o.total_amount) FILTER (WHERE o.payment_method = 'cashier'), 0)::int AS cashier_revenue,
      COALESCE(SUM(o.total_amount), 0)::int AS total_revenue
    FROM orders o
    WHERE o.status IN ('preparing', 'ready', 'completed')
      AND to_char(o.created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') = $1
    GROUP BY 1
    ORDER BY 1 DESC
  `;

  const todayOrdersSql = `
    SELECT
      o.id,
      o.order_code,
      o.customer_name,
      o.payment_method,
      o.status,
      o.total_amount,
      o.created_at,
      COALESCE(
        string_agg(oi.quantity || 'x ' || oi.product_name, ', ' ORDER BY oi.product_name),
        ''
      ) AS items_summary
    FROM orders o
    LEFT JOIN order_items oi ON oi.order_id = o.id
    WHERE (o.created_at AT TIME ZONE 'Asia/Jakarta')::date = $1::date
      AND o.status IN ('preparing', 'ready', 'completed')
    GROUP BY o.id
    ORDER BY o.created_at DESC
    LIMIT 100
  `;

  const [
    summaryRes,
    topTodayRes,
    topMonthRes,
    dailyRes,
    todayOrdersRes,
  ] = await Promise.all([
    query(summarySql, [targetDate, targetMonth]),
    query(topProductsTodaySql, [targetDate]),
    query(topProductsSql, [targetMonth]),
    query(dailyBreakdownSql, [targetMonth]),
    query(todayOrdersSql, [targetDate]),
  ]);

  const row = summaryRes.rows[0] || {};

  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    data: {
      date: targetDate,
      month: targetMonth,
      today: {
        confirmed_orders: row.today_confirmed_orders || 0,
        completed_orders: row.today_completed_orders || 0,
        pending_orders: row.today_pending_orders || 0,
        cancelled_orders: row.today_cancelled_orders || 0,
        total_revenue: row.today_revenue || 0,
        qris_revenue: row.today_qris_revenue || 0,
        cashier_revenue: row.today_cashier_revenue || 0,
      },
      month_summary: {
        confirmed_orders: row.month_confirmed_orders || 0,
        completed_orders: row.month_completed_orders || 0,
        pending_orders: row.month_pending_orders || 0,
        cancelled_orders: row.month_cancelled_orders || 0,
        total_revenue: row.month_revenue || 0,
        qris_revenue: row.month_qris_revenue || 0,
        cashier_revenue: row.month_cashier_revenue || 0,
      },
      top_products_today: topTodayRes.rows,
      top_products_month: topMonthRes.rows,
      daily_breakdown: dailyRes.rows,
      today_orders: todayOrdersRes.rows,
    },
  });
}
