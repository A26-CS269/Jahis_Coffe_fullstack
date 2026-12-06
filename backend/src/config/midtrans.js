import crypto from 'node:crypto';
import { env } from './env.js';

const SNAP_BASE_URL = env.midtransIsProduction
  ? 'https://app.midtrans.com/snap/v1'
  : 'https://app.sandbox.midtrans.com/snap/v1';

const CORE_API_BASE_URL = env.midtransIsProduction
  ? 'https://api.midtrans.com/v2'
  : 'https://api.sandbox.midtrans.com/v2';

export function isMidtransConfigured() {
  return (
    Boolean(env.midtransServerKey) &&
    !env.midtransServerKey.includes('XXXXXXXXXXXXXXXX')
  );
}

function getAuthHeader() {
  if (!isMidtransConfigured()) {
    throw Object.assign(
      new Error(
        'Midtrans Server Key belum dikonfigurasi. Silakan lengkapi MIDTRANS_SERVER_KEY di backend/.env atau pilih metode Bayar di Kasir.'
      ),
      { statusCode: 503 }
    );
  }
  const encoded = Buffer.from(`${env.midtransServerKey}:`).toString('base64');
  return `Basic ${encoded}`;
}

export async function createSnapTransaction({
  orderId,
  grossAmount,
  customerName,
  customerEmail,
  items,
}) {
  const payload = {
    transaction_details: {
      order_id: orderId,
      gross_amount: grossAmount,
    },
    enabled_payments: ['other_qris', 'gopay', 'shopeepay'],
    item_details: items.map((item) => ({
      id: String(item.product_id),
      price: Number(item.unit_price),
      quantity: Number(item.quantity),
      name: String(item.product_name).slice(0, 50),
    })),
    customer_details: {
      first_name: customerName,
      email: customerEmail || 'pelanggan@kopikita.id',
    },
  };

  const response = await fetch(`${SNAP_BASE_URL}/transactions`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: getAuthHeader(),
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw Object.assign(
      new Error(data?.error_messages?.[0] || 'Gagal membuat transaksi Midtrans Snap'),
      { statusCode: 502, details: data }
    );
  }

  return {
    token: data.token,
    redirect_url: data.redirect_url,
  };
}

export function verifyWebhookSignature({
  order_id,
  status_code,
  gross_amount,
  signature_key,
}) {
  if (!env.midtransServerKey || !signature_key) {
    return false;
  }

  const rawString = `${order_id}${status_code}${gross_amount}${env.midtransServerKey}`;
  const expectedSignature = crypto
    .createHash('sha512')
    .update(rawString)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const receivedBuf = Buffer.from(String(signature_key), 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export async function fetchTransactionStatus(orderId) {
  const response = await fetch(`${CORE_API_BASE_URL}/${encodeURIComponent(orderId)}/status`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: getAuthHeader(),
    },
  });

  const data = await response.json();
  if (!response.ok && response.status !== 404) {
    throw Object.assign(
      new Error(data?.status_message || 'Gagal menyinkronkan status ke Midtrans'),
      { statusCode: 502, details: data }
    );
  }

  return data;
}

export function mapMidtransStatus(transactionStatus, fraudStatus) {
  if (transactionStatus === 'capture') {
    return fraudStatus === 'accept' ? 'settlement' : 'pending';
  }
  if (transactionStatus === 'settlement') {
    return 'settlement';
  }
  if (transactionStatus === 'pending') {
    return 'pending';
  }
  if (transactionStatus === 'expire') {
    return 'expire';
  }
  if (transactionStatus === 'cancel') {
    return 'cancel';
  }
  if (transactionStatus === 'deny') {
    return 'deny';
  }
  return 'failure';
}
