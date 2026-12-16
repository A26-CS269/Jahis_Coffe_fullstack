export const STATUS_CONFIG = {
  pending_payment: {
    label: 'Menunggu Bayar',
    badge: 'bg-amber-100 text-amber-900',
    next: 'preparing',
    nextLabel: 'Proses Pesanan',
  },
  preparing: {
    label: 'Sedang Disiapkan',
    badge: 'bg-blue-100 text-blue-900',
    next: 'ready',
    nextLabel: 'Tandai Siap',
  },
  ready: {
    label: 'Siap Disajikan',
    badge: 'bg-emerald-100 text-emerald-900',
    next: 'completed',
    nextLabel: 'Selesaikan',
  },
  completed: {
    label: 'Selesai',
    badge: 'bg-cream-200 text-coffee-900',
  },
  cancelled: {
    label: 'Dibatalkan',
    badge: 'bg-red-100 text-red-800',
  },
};

export const FILTER_TABS = [
  { key: 'all', label: 'Semua' },
  { key: 'pending_payment', label: 'Menunggu Bayar' },
  { key: 'preparing', label: 'Disiapkan' },
  { key: 'ready', label: 'Siap' },
  { key: 'completed', label: 'Selesai' },
  { key: 'cancelled', label: 'Batal' },
];

export const STOCK_FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'available', label: 'Tersedia' },
  { key: 'soldout', label: 'Habis' },
  { key: 'favorite', label: 'Favorit' },
];

export function getTodayJakartaDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function formatReadableDate(dateStr) {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function buildCashierLineKey(productId, options) {
  return `${productId}::${options?.temperature || ''}::${options?.sugar || ''}`;
}
