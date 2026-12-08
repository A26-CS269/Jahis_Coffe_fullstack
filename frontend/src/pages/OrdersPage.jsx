import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Coffee,
  QrCode,
  Receipt,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { apiRequest, formatRupiah, loadMidtransSnap } from '../services/api.js';

const STATUS_LABELS = {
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

const PROGRESS_STEPS = ['Bayar', 'Dibuat', 'Sudah Jadi', 'Diambil'];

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
  const location = useLocation();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [syncingId, setSyncingId] = useState(null);
  const [feedback, setFeedback] = useState(location.state?.feedback || '');

  const fetchOrders = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiRequest('/orders');
      setOrders(res.data || []);
    } catch (err) {
      const msg = err.message || '';
      const isServerDown =
        msg.includes('menghubungi server') ||
        msg.includes('Failed to fetch') ||
        msg.includes('NetworkError');
      setErrorMsg(
        isServerDown
          ? 'Server backend belum aktif. Jalankan server API untuk memuat dan memantau status kopi secara real-time.'
          : msg
      );
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Auto-refresh & auto-sync QRIS setiap 10 detik bila masih ada pesanan aktif
  useEffect(() => {
    const hasActive = orders.some((o) =>
      ['pending_payment', 'preparing', 'ready'].includes(o.status)
    );
    if (!hasActive) return undefined;

    const timer = window.setInterval(async () => {
      const pendingQrisOrders = orders.filter(
        (o) =>
          o.payment_method === 'qris' &&
          o.status === 'pending_payment' &&
          o.snap_token
      );
      if (pendingQrisOrders.length > 0) {
        await Promise.allSettled(
          pendingQrisOrders.map((o) =>
            apiRequest(`/payments/${o.id}/sync`, { method: 'POST' })
          )
        );
      }
      fetchOrders({ silent: true });
    }, 10000);

    return () => window.clearInterval(timer);
  }, [orders, fetchOrders]);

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

      const syncAndRefresh = async () => {
        try {
          await apiRequest(`/payments/${order.id}/sync`, { method: 'POST' });
        } catch {
          // Abaikan jika transaksi belum selesai
        }
        await fetchOrders({ silent: true });
      };

      const snap = await loadMidtransSnap();
      if (snap && token) {
        snap.pay(token, {
          onSuccess: syncAndRefresh,
          onPending: syncAndRefresh,
          onError: () => fetchOrders({ silent: true }),
          onClose: syncAndRefresh,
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
            Pantau Status Kopi • Ambil Mandiri
          </p>
          <h1 className="font-display text-2xl font-bold text-espresso-900 sm:text-3xl">
            Pesanan Saya
          </h1>
          <p className="mt-1 text-xs text-coffee-500">
            Lihat progres pesananmu di sini. Jika status sudah{' '}
            <strong className="text-emerald-700">Sudah Jadi!</strong>, silakan
            langsung ambil di counter bar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            + Pesan Lagi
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
            Pesan kopi atau matcha favoritmu, lalu pantau status jadinya langsung
            di halaman ini.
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
            const isReady = order.status === 'ready';
            const isPreparing = order.status === 'preparing';

            return (
              <article
                key={order.id}
                className={`flex flex-col justify-between rounded-2xl bg-white p-5 shadow-2xs ring-1 transition ${
                  isReady
                    ? 'ring-2 ring-emerald-500 shadow-md'
                    : 'ring-cream-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-espresso-900">
                        {order.order_code}
                      </p>
                      <p className="mt-0.5 text-[11px] text-coffee-500">
                        {order.customer_name} • Ambil Mandiri •{' '}
                        {formatDateTime(order.created_at)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${badge.color}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  {/* Highlight Banner Status Sudah Jadi / Sedang Dibuat */}
                  {isReady && (
                    <div className="mt-3.5 flex items-start gap-2.5 rounded-xl bg-emerald-50 p-3 text-emerald-950 ring-1 ring-emerald-300">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <p className="text-xs font-extrabold">
                          Kopi Kamu Sudah Jadi! Tinggal Ambil
                        </p>
                        <p className="mt-0.5 text-[11px] text-emerald-800">
                          Silakan menuju counter bar JahisCoffee dan tunjukkan kode{' '}
                          <strong>{order.order_code}</strong>.
                        </p>
                      </div>
                    </div>
                  )}

                  {isPreparing && (
                    <div className="mt-3.5 flex items-start gap-2.5 rounded-xl bg-blue-50 p-3 text-blue-950 ring-1 ring-blue-200">
                      <Coffee className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <div>
                        <p className="text-xs font-extrabold">
                          Kopi Belum Jadi — Sedang Dibuat Barista
                        </p>
                        <p className="mt-0.5 text-[11px] text-blue-800">
                          Mohon tunggu sebentar ya, status akan otomatis berubah saat
                          sudah siap diambil.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Visual Progress Stepper */}
                  {badge.step >= 0 && (
                    <div className="mt-4 grid grid-cols-4 gap-1.5">
                      {PROGRESS_STEPS.map((label, idx) => {
                        const active = idx <= badge.step;
                        return (
                          <div key={label} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full transition ${
                                isReady && idx === 2
                                  ? 'bg-emerald-500'
                                  : active
                                  ? 'bg-amber-cta'
                                  : 'bg-cream-200'
                              }`}
                            />
                            <p
                              className={`text-center text-[10px] font-bold ${
                                isReady && idx === 2
                                  ? 'text-emerald-700'
                                  : active
                                  ? 'text-espresso-900'
                                  : 'text-coffee-500/70'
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
                      Total (
                      {order.payment_method === 'qris'
                        ? 'QRIS'
                        : 'Tunai di Kasir'}
                      )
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
                      Pembayaran QRIS otomatis terverifikasi
                    </div>
                  )}

                  {order.payment_method === 'cashier' &&
                    order.status !== 'cancelled' && (
                      <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-coffee-700">
                        <Clock className="h-3.5 w-3.5 text-caramel-600" />
                        Dipesan &amp; dibayar tunai melalui kasir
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
