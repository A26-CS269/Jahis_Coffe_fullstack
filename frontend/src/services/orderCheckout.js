import { apiRequest, loadMidtransSnap } from './api.js';

export const QUICK_TABLES = ['01', '02', '03', '04', '05', '06', 'Take Away'];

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

export async function submitOrderAndPay({
  customerName,
  tableNumber,
  notes,
  paymentMethod,
  items,
  saveGuestOrderCode,
  onOrderCreated,
  onNavigateOrders,
  showToast,
}) {
  const orderRes = await apiRequest('/orders', {
    method: 'POST',
    body: JSON.stringify({
      customer_name: customerName.trim(),
      table_number: tableNumber.trim(),
      notes: formatItemsNotes(items, notes),
      payment_method: paymentMethod,
      items: aggregateOrderItems(items),
    }),
  });

  const createdOrder = orderRes.data;
  if (createdOrder?.order_code && saveGuestOrderCode) {
    saveGuestOrderCode(createdOrder.order_code);
  }

  if (onOrderCreated) {
    onOrderCreated(createdOrder);
  }

  if (paymentMethod === 'qris') {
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
            onSuccess: () => onNavigateOrders(),
            onPending: () => onNavigateOrders(),
            onError: () => onNavigateOrders(),
            onClose: () => onNavigateOrders(),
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
            'Pesanan dibuat, tetapi QRIS gagal dimuat. Silakan coba bayar ulang di halaman Pesanan.',
          'info'
        );
      }
      onNavigateOrders(snapErr.message);
      return;
    }
  } else if (showToast) {
    showToast('Pesanan berhasil dibuat! Silakan bayar di kasir.');
  }

  onNavigateOrders();
}
