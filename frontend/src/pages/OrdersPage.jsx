import {
  AlertCircle,
  CheckCircle2,
  Clock,
  QrCode,
  Receipt,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { apiRequest, formatRupiah, loadMidtransSnap } from '../services/api.js';

const STATUS_LABELS = {
  pending_payment: {
    label: 'Menunggu Pembayaran',
    color: 'bg-amber-100 text-amber-900',
    step: 0,
  },
  preparing: {
    label: 'Sedang Disiapkan',
    color: 'bg-blue-100 text-blue-900',
    step: 1,
  },
  ready: {
    label: 'Siap Disajikan',
    color: 'bg-emerald-100 text-emerald-900',
    step: 2,
  },
  completed: {
    label: 'Selesai',
    color: 'bg-cream-200 text-coffee-900',
    step: 3,
  },
  cancelled: {
    label: 'Dibatalkan',
    color: 'bg-red-100 text-red-800',
    step: -1,
  },
};

const PROGRESS_STEPS = ['Bayar', 'Disiapkan', 'Siap', 'Selesai'];

function formatDateTime(iso) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export default function OrdersPage() {
  const { user } = useAuth();
  const { guestOrderCodes, saveGuestOrderCode } = useCart();
  const location = useLocation();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [syncingId, setSyncingId] = useState(null);
  const [feedback, setFeedback] = useState(location.state?.feedback || '');
  const [lookupCode, setLookupCode] = useState('');

  const fetchOrders = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      setErrorMsg('');
      try {
        const query =
          !user && guestOrderCodes.length > 0
            ? `?codes=${encodeURIComponent(guestOrderCodes.join(','))}`
            : '';
        const res = await apiRequest(`/orders${query}`);
        setOrders(res.data || []);
      } catch (err) {
        const msg = err.message || '';
        const isServerDown =
          msg.includes('menghubungi server') ||
          msg.includes('Failed to fetch') ||
          msg.includes('NetworkError');
        setErrorMsg(
          isServerDown
            ? 'Server backend belum aktif. Jalankan server API untuk memuat dan melacak pesanan secara real-time.'
            : msg
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user, guestOrderCodes]
  );

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Auto-refresh setiap 15 detik bila masih ada pesanan aktif
  useEffect(() => {
    const hasActive = orders.some((o) =>
      ['pending_payment', 'preparing', 'ready'].includes(o.status)
    );
    if (!hasActive) return undefined;
    const timer = window.setInterval(() => {
      fetchOrders({ silent: true });
    }, 15000);
    return () => window.clearInterval(timer);
  }, [orders, fetchOrders]);

  async function handleLookupSubmit(e) {
    e.preventDefault();
    const cleaned = lookupCode.trim().toUpperCase();
    if (!cleaned) return;
    saveGuestOrderCode(cleaned);
    setLookupCode('');
    setFeedback(`Melacak kode pesanan ${cleaned}...`);
  }

  async function handleFallbackSync(orderId) {
    setSyncingId(orderId);
    setFeedback('');
    try {
      const res = await apiRequest(`/payments/${orderId}/sync`, {
        method: 'POST',
      });
      setFeedback(res.message || 'Status pembayaran berhasil disinkronkan.');
      await fetchOrders({ silent: true });
    } catch (err) {
      setFeedback(err.message || 'Gagal menyinkronkan status pembayaran.');
    } finally {
      setSyncingId(null);
    }
  }

  async function handlePayWithSnap(order) {
    try {
      let token = order.snap_token;
      let redirectUrl = order.snap_redirect_url;

      if (!token) {
        const snapRes = await apiRequest('/payments/snap', {
          method: 'POST',
          body: JSON.stringify({ order_id: order.id }),
        });
        token = snapRes.data.snap_token;
        redirectUrl = snapRes.data.redirect_url;
      }

      const snap = await loadMidtransSnap();
      if (snap && token) {
        snap.pay(token, {
          onSuccess: () => fetchOrders({ silent: true }),
          onPending: () => fetchOrders({ silent: true }),
          onError: () => fetchOrders({ silent: true }),
          onClose: () => fetchOrders({ silent: true }),
        });
      } else if (redirectUrl) {
        window.open(redirectUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setFeedback(err.message || 'Gagal membuka jendela pembayaran QRIS.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-caramel-600 uppercase">
            Riwayat &amp; Status Real-Time
          </p>
          <h1 className="font-display text-2xl font-bold text-espresso-900 sm:text-3xl">
            Pesanan Saya
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleLookupSubmit} className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-coffee-500" />
            <input
              type="text"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="Lacak kode KK-..."
              className="w-full rounded-xl bg-white py-2 pr-3 pl-8 text-xs font-medium text-espresso-900 ring-1 ring-cream-200 placeholder:text-coffee-500/70 focus:ring-2 focus:ring-amber-cta focus:outline-none"
            />
          </form>

          <button
            type="button"
            onClick={() => fetchOrders()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-espresso-900 ring-1 ring-cream-200 hover:bg-cream-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>

          <Link
            to="/menu"
            className="rounded-xl bg-amber-cta px-3.5 py-2 text-xs font-extrabold text-espresso-900 shadow-xs transition hover:bg-amber-hover"
          >
            + Pesanan Baru
          </Link>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-cream-100 px-4 py-3 text-xs font-semibold text-espresso-900 ring-1 ring-cream-200">
          {feedback}
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 ring-1 ring-red-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading && orders.length === 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-2xl bg-cream-100"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl bg-white px-6 py-16 text-center shadow-xs ring-1 ring-cream-200">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cream-100 text-coffee-700">
            <Receipt className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-base font-extrabold text-espresso-900">
            Belum ada pesanan aktif
          </h2>
          <p className="mt-1 max-w-xs text-xs text-coffee-500">
            Mulai pesan minuman favoritmu atau masukkan kode pesanan (KK-...) di atas.
          </p>
          <Link
            to="/menu"
            className="mt-5 rounded-xl bg-amber-cta px-5 py-2.5 text-xs font-extrabold text-espresso-900 shadow transition hover:bg-amber-hover"
          >
            Lihat Menu
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((order) => {
            const badge = STATUS_LABELS[order.status] || {
              label: order.status,
              color: 'bg-cream-100 text-coffee-900',
              step: 0,
            };
            const isPendingQris =
              order.payment_method === 'qris' &&
              order.status === 'pending_payment';

            return (
              <article
                key={order.id}
                className="flex flex-col justify-between rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-espresso-900">
                        {order.order_code}
                      </p>
                      <p className="mt-0.5 text-[11px] text-coffee-500">
                        Meja {order.table_number} • {order.customer_name} •{' '}
                        {formatDateTime(order.created_at)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${badge.color}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  {/* Visual Progress Stepper */}
                  {badge.step >= 0 && (
                    <div className="mt-4 grid grid-cols-4 gap-1.5">
                      {PROGRESS_STEPS.map((label, idx) => {
                        const active = idx <= badge.step;
                        return (
                          <div key={label} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full transition ${
                                active ? 'bg-amber-cta' : 'bg-cream-200'
                              }`}
                            />
                            <p
                              className={`text-center text-[10px] font-bold ${
                                active ? 'text-espresso-900' : 'text-coffee-500/70'
                              }`}
                            >
                              {label}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <ul className="mt-4 space-y-1.5 border-t border-cream-100 pt-3 text-xs text-coffee-700">
                    {(order.items || []).map((item, idx) => (
                      <li key={item.id || idx} className="flex justify-between gap-2">
                        <span>
                          <strong className="text-espresso-900">
                            {item.quantity}x
                          </strong>{' '}
                          {item.product_name}
                        </span>
                        <span className="font-semibold text-espresso-900">
                          {formatRupiah(item.subtotal)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {order.notes && (
                    <p className="mt-3 rounded-xl bg-cream-50 px-3 py-2 text-[11px] text-coffee-700 ring-1 ring-cream-200/70">
                      <span className="font-bold text-espresso-900">Catatan:</span>{' '}
                      {order.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 border-t border-cream-100 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-coffee-500">
                      Total ({order.payment_method === 'qris' ? 'QRIS' : 'Kasir'})
                    </span>
                    <span className="text-base font-extrabold text-espresso-900">
                      {formatRupiah(order.total_amount)}
                    </span>
                  </div>

                  {isPendingQris && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handlePayWithSnap(order)}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-cta px-3 py-2.5 text-xs font-extrabold text-espresso-900 hover:bg-amber-hover"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        Bayar QRIS
                      </button>
                      <button
                        type="button"
                        disabled={syncingId === order.id}
                        onClick={() => handleFallbackSync(order.id)}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-cream-100 px-3 py-2.5 text-xs font-bold text-espresso-900 hover:bg-cream-200 disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${
                            syncingId === order.id ? 'animate-spin' : ''
                          }`}
                        />
                        Cek Status
                      </button>
                    </div>
                  )}

                  {order.payment_status === 'settlement' && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Pembayaran QRIS terverifikasi
                    </div>
                  )}

                  {order.payment_method === 'cashier' &&
                    order.status === 'preparing' && (
                      <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-coffee-700">
                        <Clock className="h-3.5 w-3.5 text-caramel-600" />
                        Silakan bayar di kasir saat pesanan siap
                      </div>
                    )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
