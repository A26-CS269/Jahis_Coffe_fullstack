import crypto from 'node:crypto';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  deleteUploadedMedia,
  extToMimeType,
  getAppSetting,
  hasUploadedMedia,
  saveUploadedMedia,
  setAppSetting,
} from '../config/appStorage.js';
import { query, withTransaction } from '../config/db.js';
import {
  createSnapTransaction,
  fetchTransactionStatus,
  isMidtransConfigured,
  mapMidtransStatus,
  verifyWebhookSignature,
} from '../config/midtrans.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const QRIS_UPLOADS_DIR = path.resolve(__dirname, '../../uploads/qris');
const QRIS_PROOFS_DIR = path.resolve(__dirname, '../../uploads/qris-proofs');
const FRONTEND_PUBLIC_IMAGES_DIR = path.resolve(
  __dirname,
  '../../../frontend/public/images'
);
const QRIS_CONFIG_FILE = path.join(QRIS_UPLOADS_DIR, 'config.json');
const QRIS_SETTING_KEY = 'qris_config';
const MAX_QRIS_BYTES = 2.5 * 1024 * 1024;

function detectImageExtension(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'webp';
  }
  return null;
}

function findPublicFolderQrisUrl() {
  const names = ['qris-toko', 'qris-jahis', 'qris'];
  const exts = ['.webp', '.jpg', '.jpeg', '.png'];
  for (const base of names) {
    for (const ext of exts) {
      const candidate = path.join(FRONTEND_PUBLIC_IMAGES_DIR, `${base}${ext}`);
      if (fsSync.existsSync(candidate)) {
        return `/images/${base}${ext}`;
      }
    }
  }
  return null;
}

async function readStaticQrisMeta() {
  try {
    let parsed = await getAppSetting(QRIS_SETTING_KEY);
    if (!parsed) {
      const raw = await fs.readFile(QRIS_CONFIG_FILE, 'utf8');
      parsed = JSON.parse(raw);
    }
    let uploadedUrl = null;
    if (parsed?.fileName) {
      const safeName = path.basename(parsed.fileName);
      const inDb = await hasUploadedMedia(`qris/${safeName}`).catch(() => false);
      if (inDb) {
        uploadedUrl = `/api/uploads/qris/${safeName}`;
      } else {
        const fullPath = path.join(QRIS_UPLOADS_DIR, safeName);
        try {
          await fs.access(fullPath);
          uploadedUrl = `/api/uploads/qris/${safeName}`;
        } catch {
          uploadedUrl = null;
        }
      }
    }
    return {
      fileName: uploadedUrl ? path.basename(parsed.fileName) : null,
      uploadedUrl,
      merchantName: parsed?.merchantName || 'JahisCoffee',
      mode: parsed?.mode === 'static' ? 'static' : 'auto',
      updatedAt: parsed?.updatedAt || null,
    };
  } catch {
    return {
      fileName: null,
      uploadedUrl: null,
      merchantName: 'JahisCoffee',
      mode: 'auto',
      updatedAt: null,
    };
  }
}

async function buildQrisConfigPayload() {
  const meta = await readStaticQrisMeta();
  const midtransReady = isMidtransConfigured();
  const staticUrl = meta.uploadedUrl || findPublicFolderQrisUrl();
  const effectiveMode =
    meta.mode === 'auto' && midtransReady ? 'midtrans' : 'static';

  return {
    midtrans_configured: midtransReady,
    mode: meta.mode,
    effective_mode: effectiveMode,
    static_qris_url: staticUrl,
    has_uploaded_qris: Boolean(meta.uploadedUrl),
    merchant_name: meta.merchantName,
    updated_at: meta.updatedAt,
  };
}

export async function getQrisConfig(_req, res) {
  const payload = await buildQrisConfigPayload();
  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    data: payload,
  });
}

export async function updateQrisMode(req, res) {
  const { mode, merchant_name } = req.body;
  const prev = await readStaticQrisMeta();

  const nextMeta = {
    fileName: prev.fileName,
    merchantName:
      (merchant_name !== undefined ? merchant_name : prev.merchantName).trim() ||
      'JahisCoffee',
    mode,
    updatedAt: new Date().toISOString(),
  };

  await setAppSetting(QRIS_SETTING_KEY, nextMeta);

  await fs
    .mkdir(QRIS_UPLOADS_DIR, { recursive: true })
    .then(() =>
      fs.writeFile(QRIS_CONFIG_FILE, JSON.stringify(nextMeta, null, 2), 'utf8')
    )
    .catch(() => {});

  const payload = await buildQrisConfigPayload();
  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    message:
      payload.effective_mode === 'midtrans'
        ? 'Mode QRIS Otomatis (Midtrans) diaktifkan'
        : 'Mode QRIS Foto Biasa (Demo / Manual) diaktifkan',
    data: payload,
  });
}

export async function uploadQrisImage(req, res) {
  const { data_url, merchant_name } = req.body;
  const commaIdx = data_url.indexOf(',');
  const base64Data = commaIdx !== -1 ? data_url.slice(commaIdx + 1) : '';
  const buffer = Buffer.from(base64Data, 'base64');

  if (!buffer.length || buffer.length > MAX_QRIS_BYTES) {
    throw Object.assign(
      new Error('Ukuran gambar QRIS tidak valid atau melebihi 2,5 MB.'),
      { statusCode: 400 }
    );
  }

  const ext = detectImageExtension(buffer);
  if (!ext) {
    throw Object.assign(
      new Error(
        'File gambar QRIS rusak atau format tidak didukung (JPG/PNG/WebP).'
      ),
      { statusCode: 400 }
    );
  }

  const prev = await readStaticQrisMeta();
  if (prev.fileName) {
    await deleteUploadedMedia(`qris/${prev.fileName}`).catch(() => {});
    await fs
      .unlink(path.join(QRIS_UPLOADS_DIR, prev.fileName))
      .catch(() => {});
  }

  const fileName = `qris-jahiscoffee-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
  await saveUploadedMedia({
    mediaKey: `qris/${fileName}`,
    mimeType: extToMimeType(ext),
    buffer,
  });

  const nextMeta = {
    fileName,
    merchantName:
      (merchant_name || prev.merchantName || 'JahisCoffee').trim() ||
      'JahisCoffee',
    // Saat upload gambar QRIS toko, otomatis set ke mode 'static' agar langsung tampil di semua pembayaran
    mode: 'static',
    updatedAt: new Date().toISOString(),
  };

  await setAppSetting(QRIS_SETTING_KEY, nextMeta);

  await fs
    .mkdir(QRIS_UPLOADS_DIR, { recursive: true })
    .then(async () => {
      await fs.writeFile(path.join(QRIS_UPLOADS_DIR, fileName), buffer);
      await fs.writeFile(
        QRIS_CONFIG_FILE,
        JSON.stringify(nextMeta, null, 2),
        'utf8'
      );
    })
    .catch(() => {});

  const payload = await buildQrisConfigPayload();
  res.setHeader('Cache-Control', 'no-store');
  return res.status(201).json({
    success: true,
    message: 'Gambar QRIS Toko berhasil dipasang untuk semua pembayaran QRIS',
    data: payload,
  });
}

export async function deleteQrisImage(_req, res) {
  const prev = await readStaticQrisMeta();
  if (prev.fileName) {
    await deleteUploadedMedia(`qris/${prev.fileName}`).catch(() => {});
    await fs
      .unlink(path.join(QRIS_UPLOADS_DIR, prev.fileName))
      .catch(() => {});
  }

  const nextMeta = {
    fileName: null,
    merchantName: prev.merchantName || 'JahisCoffee',
    mode: prev.mode || 'auto',
    updatedAt: new Date().toISOString(),
  };

  await setAppSetting(QRIS_SETTING_KEY, nextMeta);

  await fs
    .mkdir(QRIS_UPLOADS_DIR, { recursive: true })
    .then(() =>
      fs.writeFile(QRIS_CONFIG_FILE, JSON.stringify(nextMeta, null, 2), 'utf8')
    )
    .catch(() => {});

  const payload = await buildQrisConfigPayload();
  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    message: 'Gambar unggahan QRIS Kasir dihapus',
    data: payload,
  });
}

export async function confirmStaticQrisPayment(req, res) {
  const { orderId } = req.params;
  const { proof_data_url } = req.body;

  const orderRes = await query('SELECT * FROM orders WHERE id = $1', [orderId]);
  if (orderRes.rowCount === 0) {
    return res.status(404).json({
      success: false,
      message: 'Pesanan tidak ditemukan',
    });
  }

  const order = orderRes.rows[0];
  const isStaff = ['cashier', 'admin'].includes(req.user.role);
  if (!isStaff && order.user_id !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Anda tidak memiliki akses ke pesanan ini',
    });
  }

  if (order.payment_method !== 'qris') {
    return res.status(400).json({
      success: false,
      message: 'Pesanan ini menggunakan metode bayar tunai di kasir',
    });
  }

  let proofUrl = null;
  if (proof_data_url) {
    const commaIdx = proof_data_url.indexOf(',');
    const base64Data = commaIdx !== -1 ? proof_data_url.slice(commaIdx + 1) : '';
    const buffer = Buffer.from(base64Data, 'base64');

    if (!buffer.length || buffer.length > MAX_QRIS_BYTES) {
      throw Object.assign(
        new Error('Ukuran foto bukti bayar melebihi 2,5 MB.'),
        { statusCode: 400 }
      );
    }
    const ext = detectImageExtension(buffer);
    if (!ext) {
      throw Object.assign(
        new Error('Format foto bukti bayar tidak didukung (JPG/PNG/WebP).'),
        { statusCode: 400 }
      );
    }

    const fileName = `bukti-${order.order_code.toLowerCase()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
    await saveUploadedMedia({
      mediaKey: `qris-proofs/${fileName}`,
      mimeType: extToMimeType(ext),
      buffer,
    });
    await fs
      .mkdir(QRIS_PROOFS_DIR, { recursive: true })
      .then(() => fs.writeFile(path.join(QRIS_PROOFS_DIR, fileName), buffer))
      .catch(() => {});
    proofUrl = `/api/uploads/qris-proofs/${fileName}`;
  }

  const metaJson = {
    mode: 'static_qris',
    customer_confirmed: true,
    confirmed_at: new Date().toISOString(),
    ...(proofUrl ? { proof_image_url: proofUrl } : {}),
  };

  await query(
    `INSERT INTO payments (
       order_id, midtrans_order_id, payment_type, gross_amount, status, raw_notification
     ) VALUES ($1, $2, 'static_qris', $3, 'pending', $4::jsonb)
     ON CONFLICT (order_id) DO UPDATE SET
       payment_type = 'static_qris',
       raw_notification = COALESCE(payments.raw_notification, '{}'::jsonb) || $4::jsonb,
       updated_at = now()`,
    [
      order.id,
      `STATIC-${order.order_code}`,
      order.total_amount,
      JSON.stringify(metaJson),
    ]
  );

  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    message:
      'Konfirmasi pembayaran QRIS terkirim! Kasir akan segera memverifikasi pesananmu.',
    data: {
      order_id: order.id,
      customer_confirmed_payment: true,
      payment_proof_url: proofUrl,
    },
  });
}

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
  const isStaff = ['cashier', 'admin'].includes(req.user.role);
  if (!isStaff && order.user_id !== req.user.id) {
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
      order_id, midtrans_order_id, snap_token, snap_redirect_url, payment_type, gross_amount, status
    ) VALUES ($1, $2, $3, $4, 'qris', $5, 'pending')
    ON CONFLICT (order_id) DO UPDATE SET
      midtrans_order_id = EXCLUDED.midtrans_order_id,
      snap_token = EXCLUDED.snap_token,
      snap_redirect_url = EXCLUDED.snap_redirect_url,
      payment_type = 'qris',
      updated_at = now()`,
    [
      order.id,
      midtransOrderId,
      snap.token,
      snap.redirect_url,
      order.total_amount,
    ]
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
  const isStaff = ['cashier', 'admin'].includes(req.user.role);
  if (!isStaff && payment.user_id !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Anda tidak memiliki akses ke status pembayaran pesanan ini',
    });
  }

  if (payment.payment_type === 'static_qris' && !payment.snap_token) {
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      success: true,
      message:
        payment.status === 'settlement'
          ? 'Pembayaran QRIS sudah dikonfirmasi oleh kasir!'
          : 'Menunggu verifikasi pembayaran QRIS oleh kasir.',
      data: {
        payment_status: payment.status,
      },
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
