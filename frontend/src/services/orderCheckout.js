import { apiRequest, loadMidtransSnap } from './api.js';

export function formatItemsNotes(items, extraNotes = '') {
  const itemNotes = items
    .filter((i) => i.options)
    .map((i) => {
      const specs = [
        i.options.temperature,
        i.options.sugar,
        i.options.itemNote,
      ]
        .filter(Boolean)
        .join(', ');
      return `${i.quantity}x ${i.name} (${specs})`;
    });

  const parts = [];
  if (itemNotes.length > 0) parts.push(itemNotes.join(' | '));
  if (extraNotes.trim()) parts.push(extraNotes.trim());
  return parts.join(' — ').slice(0, 500);
}

export function aggregateOrderItems(items) {
  const grouped = new Map();
  for (const item of items) {
    grouped.set(item.id, (grouped.get(item.id) || 0) + item.quantity);
  }
  return Array.from(grouped.entries()).map(([product_id, quantity]) => ({
    product_id,
    quantity,
  }));
}

async function tryAutoSyncPayment(orderId) {
  try {
    await apiRequest(`/payments/${orderId}/sync`, { method: 'POST' });
  } catch {
    // Abaikan bila belum dibayar atau webhook sedang memproses
  }
}

export async function submitOrderAndPay({
  customerName,
  notes,
  paymentMethod = 'qris',
  items,
  onOrderCreated,
  onNavigateOrders,
  showToast,
}) {
  const orderRes = await apiRequest('/orders', {
    method: 'POST',
    body: JSON.stringify({
      customer_name: customerName.trim(),
      notes: formatItemsNotes(items, notes),
      payment_method: paymentMethod,
      items: aggregateOrderItems(items),
    }),
  });

  const createdOrder = orderRes.data;

  if (onOrderCreated) {
    onOrderCreated(createdOrder);
  }

  if (paymentMethod === 'qris') {
    let effectiveMode = 'static';
    try {
      const cfgRes = await apiRequest('/payments/qris-config');
      effectiveMode = cfgRes.data?.effective_mode || 'static';
    } catch {
      effectiveMode = 'static';
    }

    // Mode QRIS Foto Biasa (Demo Sementara / Manual)
    if (effectiveMode !== 'midtrans') {
      if (showToast) {
        showToast(
          'Pesanan dibuat! Silakan scan gambar QRIS JahisCoffee untuk pembayaran.'
        );
      }
      onNavigateOrders('', { openQrisOrderId: createdOrder.id });
      return;
    }

    // Mode QRIS Otomatis (Midtrans Snap)
    try {
      const snapRes = await apiRequest('/payments/snap', {
        method: 'POST',
        body: JSON.stringify({ order_id: createdOrder.id }),
      });

      const { snap_token, redirect_url } = snapRes.data;

      try {
        const snap = await loadMidtransSnap();
        if (snap && snap_token) {
          snap.pay(snap_token, {
            onSuccess: async () => {
              await tryAutoSyncPayment(createdOrder.id);
              if (showToast) {
                showToast(
                  'Pembayaran QRIS berhasil! Kopimu segera dibuat barista.'
                );
              }
              onNavigateOrders();
            },
            onPending: async () => {
              await tryAutoSyncPayment(createdOrder.id);
              onNavigateOrders();
            },
            onError: () => onNavigateOrders(),
            onClose: async () => {
              await tryAutoSyncPayment(createdOrder.id);
              onNavigateOrders();
            },
          });
          return;
        }
      } catch {
        if (redirect_url) {
          window.open(redirect_url, '_blank', 'noopener,noreferrer');
        }
      }
    } catch (snapErr) {
      if (showToast) {
        showToast(
          snapErr.message ||
            'Pesanan dibuat. Silakan lanjutkan pembayaran QRIS di halaman Pesanan.',
          'info'
        );
      }
      onNavigateOrders(snapErr.message, { openQrisOrderId: createdOrder.id });
      return;
    }
  } else if (showToast) {
    showToast(
      'Pesanan tunai berhasil dibuat dan langsung masuk antrean barista.'
    );
  }

  onNavigateOrders();
}
