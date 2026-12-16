export const STATUS_LABELS = {
  pending_payment: {
    label: 'Belum Bayar',
    color: 'bg-amber-100 text-amber-900',
    step: 0,
  },
  preparing: {
    label: 'Sedang Dibuat',
    color: 'bg-blue-100 text-blue-900',
    step: 1,
  },
  ready: {
    label: 'Sudah Jadi! Tinggal Ambil',
    color: 'bg-emerald-100 text-emerald-900',
    step: 2,
  },
  completed: {
    label: 'Sudah Diambil',
    color: 'bg-cream-200 text-coffee-900',
    step: 3,
  },
  cancelled: {
    label: 'Dibatalkan',
    color: 'bg-red-100 text-red-800',
    step: -1,
  },
};

export const PROGRESS_STEPS = ['Bayar', 'Dibuat', 'Sudah Jadi', 'Diambil'];

export function formatOrderDateTime(iso) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}
