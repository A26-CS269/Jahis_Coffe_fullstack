import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Coffee,
  RefreshCw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../context/ToastContext.jsx';
import { apiRequest, formatRupiah } from '../services/api.js';

const STATUS_CONFIG = {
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

const FILTER_TABS = [
  { key: 'all', label: 'Semua' },
  { key: 'pending_payment', label: 'Menunggu Bayar' },
  { key: 'preparing', label: 'Disiapkan' },
  { key: 'ready', label: 'Siap' },
  { key: 'completed', label: 'Selesai' },
  { key: 'cancelled', label: 'Batal' },
];

export default function CashierPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [updatingProductId, setUpdatingProductId] = useState(null);

  const loadOrders = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiRequest('/orders');
      setOrders(res.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat daftar pesanan.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const loadMenuStock = useCallback(async () => {
    try {
      const res = await apiRequest('/menu/products?include_unavailable=true');
      setProducts(res.data || []);
    } catch (err) {
      showToast(err.message || 'Gagal memuat daftar menu.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadOrders();
    loadMenuStock();
  }, [loadOrders, loadMenuStock]);

  // Auto-refresh antrean pesanan setiap 10 detik
  useEffect(() => {
    const timer = window.setInterval(() => {
      loadOrders({ silent: true });
    }, 10000);
    return () => window.clearInterval(timer);
  }, [loadOrders]);

  async function handleUpdateStatus(orderId, status) {
    setUpdatingOrderId(orderId);
    try {
      const res = await apiRequest(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(res.message || 'Status pesanan diperbarui');
      await loadOrders({ silent: true });
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui status pesanan', 'error');
    } finally {
      setUpdatingOrderId(null);
    }
  }

  async function handleToggleAvailability(product) {
    setUpdatingProductId(product.id);
    try {
      const res = await apiRequest(`/menu/products/${product.id}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ is_available: !product.is_available }),
      });
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? { ...p, is_available: res.data.is_available }
            : p
        )
      );
      showToast(res.message || 'Ketersediaan menu diperbarui');
    } catch (err) {
      showToast(err.message || 'Gagal mengubah ketersediaan menu', 'error');
    } finally {
      setUpdatingProductId(null);
    }
  }

  const stats = useMemo(() => {
    const active = orders.filter((o) =>
      ['pending_payment', 'preparing', 'ready'].includes(o.status)
    ).length;
    const pendingPay = orders.filter(
      (o) => o.status === 'pending_payment'
    ).length;
    const readyCount = orders.filter((o) => o.status === 'ready').length;
    const revenue = orders
      .filter((o) => o.status !== 'cancelled' && o.status !== 'pending_payment')
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    return { active, pendingPay, readyCount, revenue };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const matchStatus =
        statusFilter === 'all' || order.status === statusFilter;
      const matchSearch =
        !q ||
        order.order_code.toLowerCase().includes(q) ||
        order.customer_name.toLowerCase().includes(q) ||
        String(order.table_number).toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [orders, statusFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-espresso-900 text-amber-cta">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-wider text-caramel-600 uppercase">
              Operasional Harian
            </p>
            <h1 className="font-display text-2xl font-bold text-espresso-900">
              Panel Kasir &amp; Barista
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-white p-1 ring-1 ring-cream-200">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'orders'
                  ? 'bg-espresso-900 text-white'
                  : 'text-coffee-700 hover:bg-cream-100'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Antrean
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('menu')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'menu'
                  ? 'bg-espresso-900 text-white'
                  : 'text-coffee-700 hover:bg-cream-100'
              }`}
            >
              <Coffee className="h-3.5 w-3.5" />
              Stok Menu
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              loadOrders();
              loadMenuStock();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-espresso-900 ring-1 ring-cream-200 hover:bg-cream-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200">
          <p className="text-[11px] font-bold text-coffee-500">Pesanan Aktif</p>
          <p className="mt-1 text-2xl font-extrabold text-espresso-900">
            {stats.active}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200">
          <p className="text-[11px] font-bold text-coffee-500">Menunggu Bayar</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">
            {stats.pendingPay}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200">
          <p className="text-[11px] font-bold text-coffee-500">Siap Disajikan</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">
            {stats.readyCount}
          </p>
        </div>
        <div className="rounded-2xl bg-espresso-900 p-4 text-white shadow-sm">
          <p className="text-[11px] font-bold text-cream-200">Omzet Terkonfirmasi</p>
          <p className="mt-1 text-xl font-extrabold text-amber-cta sm:text-2xl">
            {formatRupiah(stats.revenue)}
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 ring-1 ring-red-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {activeTab === 'orders' ? (
        <div className="space-y-4">
          {/* Filter + Search */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    statusFilter === tab.key
                      ? 'bg-espresso-900 text-white'
                      : 'bg-white text-coffee-700 ring-1 ring-cream-200 hover:bg-cream-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-coffee-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode, nama, atau meja..."
                className="w-full rounded-xl bg-white py-2 pr-3 pl-8 text-xs text-espresso-900 ring-1 ring-cream-200 placeholder:text-coffee-500/70 focus:ring-2 focus:ring-amber-cta focus:outline-none"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl bg-white p-10 text-center text-xs text-coffee-500 ring-1 ring-cream-200">
              Tidak ada pesanan pada filter ini.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredOrders.map((order) => {
                const cfg = STATUS_CONFIG[order.status] || {
                  label: order.status,
                  badge: 'bg-cream-100 text-espresso-900',
                };
                const canCancel = ['pending_payment', 'preparing', 'ready'].includes(
                  order.status
                );
                const isUpdating = updatingOrderId === order.id;

                return (
                  <article
                    key={order.id}
                    className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-espresso-900">
                            {order.order_code} • Meja {order.table_number}
                          </p>
                          <p className="text-[11px] text-coffee-500">
                            {order.customer_name} •{' '}
                            {order.payment_method === 'qris' ? 'QRIS' : 'Kasir'}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${cfg.badge}`}
                        >
                          {cfg.label}
                        </span>
                      </div>

                      <ul className="mt-3 space-y-1 border-t border-cream-100 pt-2.5 text-xs text-coffee-700">
                        {(order.items || []).map((item, idx) => (
                          <li key={item.id || idx}>
                            <strong className="text-espresso-900">
                              {item.quantity}x
                            </strong>{' '}
                            {item.product_name}
                          </li>
                        ))}
                      </ul>

                      {order.notes && (
                        <p className="mt-2.5 rounded-xl bg-amber-cta/10 px-3 py-2 text-[11px] font-medium text-espresso-900 ring-1 ring-amber-cta/30">
                          Catatan: {order.notes}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 border-t border-cream-100 pt-3">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-[11px] text-coffee-500">Total</span>
                        <span className="text-sm font-extrabold text-espresso-900">
                          {formatRupiah(order.total_amount)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {cfg.next && (
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() =>
                              handleUpdateStatus(order.id, cfg.next)
                            }
                            className="flex-1 cursor-pointer rounded-xl bg-amber-cta px-3 py-2 text-xs font-extrabold text-espresso-900 transition hover:bg-amber-hover disabled:opacity-60"
                          >
                            {isUpdating ? 'Menyimpan...' : cfg.nextLabel}
                          </button>
                        )}
                        {canCancel && (
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() =>
                              handleUpdateStatus(order.id, 'cancelled')
                            }
                            className="cursor-pointer rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700 ring-1 ring-red-200 transition hover:bg-red-100 disabled:opacity-60"
                          >
                            Batalkan
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Stok Menu Tab */
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const toggling = updatingProductId === product.id;
            return (
              <div
                key={product.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3.5 shadow-2xs ring-1 ring-cream-200"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-cream-100">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Coffee className="m-3 h-6 w-6 text-caramel-500" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-espresso-900">
                      {product.name}
                    </p>
                    <p className="text-[11px] text-coffee-500">
                      {formatRupiah(product.price)} • {product.category_name}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={toggling}
                  onClick={() => handleToggleAvailability(product)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-extrabold transition disabled:opacity-60 ${
                    product.is_available
                      ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                      : 'bg-red-100 text-red-800 hover:bg-red-200'
                  }`}
                >
                  {product.is_available ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Tersedia
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5" />
                      Habis
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
