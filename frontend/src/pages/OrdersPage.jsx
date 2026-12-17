import { AlertCircle, Receipt, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import CustomerOrderCard from '../components/orders/CustomerOrderCard.jsx';
import CustomerQrisModal from '../components/orders/CustomerQrisModal.jsx';
import { StoreStatusNoticeBox } from '../components/orders/StoreStatusNoticeBox.jsx';
import OrderReceiptModal from '../components/receipt/OrderReceiptModal.jsx';
import { useStoreStatus } from '../context/StoreStatusContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useThermalPrinter } from '../hooks/useThermalPrinter.js';
import { apiRequest, loadMidtransSnap } from '../services/api.js';

export default function OrdersPage() {
  const location = useLocation();
  const { storeStatus } = useStoreStatus();
  const { showToast } = useToast();
  const printer = useThermalPrinter({ showToast });
  const autoOpenedOrderRef = useRef(null);

  const [orders, setOrders] = useState([]);
  const [qrisConfig, setQrisConfig] = useState({
    effective_mode: 'static',
    static_qris_url: null,
    merchant_name: 'JahisCoffee',
  });
  const [staticQrisOrder, setStaticQrisOrder] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [syncingId, setSyncingId] = useState(null);
  const [feedback, setFeedback] = useState(location.state?.feedback || '');

  const fetchQrisConfig = useCallback(async () => {
    try {
      const res = await apiRequest('/payments/qris-config');
      if (res.data) setQrisConfig(res.data);
    } catch {
      // Gunakan fallback mode static bila gagal
    }
  }, []);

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
    fetchQrisConfig();
  }, [fetchOrders, fetchQrisConfig]);

  // Buka otomatis modal gambar QRIS setelah checkout mandiri mode QRIS Foto Biasa
  useEffect(() => {
    const targetId = location.state?.openQrisOrderId;
    if (!targetId || autoOpenedOrderRef.current === targetId) return;
    const found = orders.find(
      (o) => o.id === targetId && o.status === 'pending_payment'
    );
    if (found && qrisConfig.effective_mode !== 'midtrans') {
      autoOpenedOrderRef.current = targetId;
      setStaticQrisOrder(found);
    }
  }, [location.state?.openQrisOrderId, orders, qrisConfig.effective_mode]);

  useEffect(() => {
    const hasActive = orders.some((o) =>
      ['pending_payment', 'preparing', 'ready'].includes(o.status)
    );
    if (!hasActive) return undefined;

    const timer = window.setInterval(async () => {
      if (qrisConfig.effective_mode === 'midtrans') {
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
      }
      fetchOrders({ silent: true });
    }, 10000);

    return () => window.clearInterval(timer);
  }, [orders, fetchOrders, qrisConfig.effective_mode]);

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

  async function handlePayQris(order) {
    if (qrisConfig.effective_mode !== 'midtrans') {
      setStaticQrisOrder(order);
      return;
    }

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
          // Abaikan bila transaksi belum selesai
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
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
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

      <StoreStatusNoticeBox storeStatus={storeStatus} />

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
            Pesan kopi atau matcha favoritmu, lalu pantau status jadinya
            langsung di halaman ini.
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
          {orders.map((order) => (
            <CustomerOrderCard
              key={order.id}
              order={order}
              qrisMode={qrisConfig.effective_mode}
              isSyncing={syncingId === order.id}
              printerConnected={printer.connected}
              printerBusy={printer.busy}
              onPayQris={handlePayQris}
              onFallbackSync={handleFallbackSync}
              onOpenReceipt={(target) => setReceiptOrder(target)}
              onDirectBluetoothPrint={(target) =>
                printer.printViaBluetooth(target)
              }
            />
          ))}
        </div>
      )}

      {staticQrisOrder && (
        <CustomerQrisModal
          order={staticQrisOrder}
          qrisConfig={qrisConfig}
          onConfirmed={() => fetchOrders({ silent: true })}
          onClose={() => setStaticQrisOrder(null)}
        />
      )}

      {receiptOrder && (
        <OrderReceiptModal
          order={receiptOrder}
          roleLabel="Nota Pelanggan"
          onClose={() => setReceiptOrder(null)}
        />
      )}
    </div>
  );
}
