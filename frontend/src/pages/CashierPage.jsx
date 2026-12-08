import {
  AlertCircle,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Coffee,
  FileDown,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { apiRequest, formatRupiah } from '../services/api.js';
import { exportRecapToPdf } from '../utils/recapPdf.js';
import CashierOrderForm from '../components/CashierOrderForm.jsx';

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

const STOCK_FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'available', label: 'Tersedia' },
  { key: 'soldout', label: 'Habis' },
];

function getTodayJakartaDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function formatReadableDate(dateStr) {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export default function CashierPage() {
  const { user } = useAuth();
  const isCashierOnly = user?.role === 'cashier';
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [menuForm, setMenuForm] = useState({
    name: '',
    slug: '',
    description: '',
    price: '',
    category_id: '',
  });
  const [savingMenuId, setSavingMenuId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [updatingProductId, setUpdatingProductId] = useState(null);
  const [cashierCustomerName, setCashierCustomerName] = useState('');
  const [cashierNotes, setCashierNotes] = useState('');
  const [cashierProductSearch, setCashierProductSearch] = useState('');
  const [cashierItems, setCashierItems] = useState([]);
  const [creatingOrder, setCreatingOrder] = useState(false);

  // Stock Search & Filter
  const [stockSearch, setStockSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all');

  // Sales Recap State
  const [recapDate, setRecapDate] = useState(() => getTodayJakartaDate());
  const [recapMonth, setRecapMonth] = useState(() =>
    getTodayJakartaDate().slice(0, 7)
  );
  const [recapData, setRecapData] = useState(null);
  const [loadingRecap, setLoadingRecap] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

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
      const [productRes, categoryRes] = await Promise.all([
        apiRequest('/menu/products?include_unavailable=true'),
        apiRequest('/menu/categories'),
      ]);
      setProducts(productRes.data || []);
      setCategories(categoryRes.data || []);
    } catch (err) {
      showToast(err.message || 'Gagal memuat daftar menu.', 'error');
    }
  }, [showToast]);

  const loadRecap = useCallback(
    async (dateVal = recapDate, monthVal = recapMonth) => {
      setLoadingRecap(true);
      try {
        const params = new URLSearchParams({
          date: dateVal,
          month: monthVal,
        });
        const res = await apiRequest(`/orders/recap?${params.toString()}`);
        setRecapData(res.data || null);
      } catch (err) {
        showToast(err.message || 'Gagal memuat rekap penjualan.', 'error');
      } finally {
        setLoadingRecap(false);
      }
    },
    [recapDate, recapMonth, showToast]
  );

  const loadCategories = useCallback(async () => {
    try {
      const res = await apiRequest('/menu/categories');
      setCategories(res.data || []);
    } catch (err) {
      showToast(err.message || 'Gagal memuat daftar kategori.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadOrders();
    loadMenuStock();
    loadCategories();
  }, [loadOrders, loadMenuStock, loadCategories]);

  useEffect(() => {
    if (activeTab === 'recap') {
      loadRecap(recapDate, recapMonth);
    }
  }, [activeTab, recapDate, recapMonth, loadRecap]);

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
      const res = await apiRequest(
        `/menu/products/${product.id}/availability`,
        {
          method: 'PATCH',
          body: JSON.stringify({ is_available: !product.is_available }),
        }
      );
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

  function handleAddCashierItem(productId) {
    const product = products.find(
      (item) => item.id === productId && item.is_available
    );
    if (!product) return;

    setCashierItems((current) => {
      const existing = current.find((item) => item.id === product.id);
      return existing
        ? current.map((item) =>
            item.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        : [...current, { ...product, quantity: 1 }];
    });
    setCashierProductSearch('');
  }

  function handleChangeCashierQuantity(productId, amount) {
    setCashierItems((current) =>
      current
        .map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  async function handleCreateCashierOrder(event) {
    event.preventDefault();
    if (!cashierCustomerName.trim() || cashierItems.length === 0) {
      showToast('Isi nama pelanggan dan pilih minimal satu menu.', 'error');
      return;
    }

    setCreatingOrder(true);
    try {
      const res = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer_name: cashierCustomerName.trim(),
          notes: cashierNotes.trim(),
          payment_method: 'cashier',
          items: cashierItems.map(({ id, quantity }) => ({
            product_id: id,
            quantity,
          })),
        }),
      });
      showToast(`Pesanan ${res.data.order_code} tercatat sebagai tunai.`);
      setCashierCustomerName('');
      setCashierNotes('');
      setCashierItems([]);
      await loadOrders({ silent: true });
    } catch (err) {
      showToast(err.message || 'Gagal membuat pesanan kasir.', 'error');
    } finally {
      setCreatingOrder(false);
    }
  }

  async function handleExportPdf() {
    if (!recapData) {
      showToast('Data rekap belum tersedia.', 'error');
      return;
    }
    setExportingPdf(true);
    try {
      const fileName = await exportRecapToPdf(recapData);
      showToast(`PDF laporan berhasil diunduh: ${fileName}`);
    } catch (err) {
      showToast(err.message || 'Gagal membuat file PDF laporan.', 'error');
    } finally {
      setExportingPdf(false);
    }
  }

  const handleSaveMenu = async (event) => {
    event.preventDefault();
    const { name, slug, description, price, category_id } = menuForm;
    if (!name || !slug || !price || !category_id) {
      showToast('Isi semua field yang diperlukan.', 'error');
      return;
    }

    setSavingMenuId(true);
    try {
      const res = await apiRequest(
        `/menu/products${savingMenuId ? `/${savingMenuId}` : ''}`,
        {
          method: savingMenuId ? 'PUT' : 'POST',
          body: JSON.stringify({
            name,
            slug,
            description,
            price: Number(price.replace(/\./g, '').replace(/,/, '.')),
            category_id,
          }),
        }
      );
      showToast(res.message || 'Menu berhasil disimpan.');
      setMenuForm({
        name: '',
        slug: '',
        description: '',
        price: '',
        category_id: '',
      });
      setSavingMenuId(null);
      await loadMenuStock();
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan menu.', 'error');
    } finally {
      setSavingMenuId(false);
    }
  };

  async function handleUpdateProduct(product, changes) {
    setSavingMenuId(product.id);
    try {
      const res = await apiRequest(`/menu/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify(changes),
      });
      setProducts((current) =>
        current.map((item) => (item.id === product.id ? res.data : item))
      );
      showToast(res.message || 'Menu berhasil diperbarui');
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui menu', 'error');
    } finally {
      setSavingMenuId(null);
    }
  }

  async function handleCreateProduct(event) {
    event.preventDefault();
    if (!menuForm.category_id || !menuForm.name.trim() || !menuForm.slug.trim()) {
      showToast('Kategori, nama, dan slug menu wajib diisi.', 'error');
      return;
    }
    setSavingMenuId('new');
    try {
      const res = await apiRequest('/menu/products', {
        method: 'POST',
        body: JSON.stringify({
          category_id: menuForm.category_id,
          name: menuForm.name.trim(),
          slug: menuForm.slug.trim().toLowerCase(),
          description: menuForm.description.trim(),
          price: Number(menuForm.price),
          is_favorite: false,
          is_available: true,
        }),
      });
      setProducts((current) => [...current, res.data]);
      setMenuForm({ name: '', slug: '', description: '', price: '', category_id: '' });
      showToast(res.message || 'Menu baru berhasil ditambahkan');
    } catch (err) {
      showToast(err.message || 'Gagal menambahkan menu', 'error');
    } finally {
      setSavingMenuId(null);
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
        order.customer_name.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [orders, statusFilter, searchQuery]);

  const stockCounts = useMemo(() => {
    const available = products.filter((p) => p.is_available).length;
    return {
      all: products.length,
      available,
      soldout: products.length - available,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    return products.filter((product) => {
      const matchStatus =
        stockFilter === 'all' ||
        (stockFilter === 'available' && product.is_available) ||
        (stockFilter === 'soldout' && !product.is_available);
      const matchSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        (product.category_name || '').toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [products, stockSearch, stockFilter]);

  const cashierProductMatches = useMemo(() => {
    const query = cashierProductSearch.trim().toLowerCase();
    if (!query) return [];

    return products
      .filter((product) => {
        if (!product.is_available) return false;
        return [
          product.name,
          product.slug,
          product.category_name,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));
      })
      .slice(0, 8);
  }, [products, cashierProductSearch]);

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
              {isCashierOnly ? 'Panel Kasir' : 'Panel Kasir & Barista'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
              Kelola Menu
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('recap')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'recap'
                  ? 'bg-espresso-900 text-white'
                  : 'text-coffee-700 hover:bg-cream-100'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Rekap Penjualan
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              loadOrders();
              loadMenuStock();
              if (activeTab === 'recap') loadRecap(recapDate, recapMonth);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-espresso-900 ring-1 ring-cream-200 hover:bg-cream-100"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                loading || loadingRecap ? 'animate-spin' : ''
              }`}
            />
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
          <p className="text-[11px] font-bold text-cream-200">
            Omzet Antrean Valid
          </p>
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

      {/* TAB 1: ANTREAN PESANAN */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <CashierOrderForm
            customerName={cashierCustomerName}
            setCustomerName={setCashierCustomerName}
            productSearch={cashierProductSearch}
            setProductSearch={(value) => {
              setCashierProductSearch(value);
            }}
            productMatches={cashierProductMatches}
            items={cashierItems}
            notes={cashierNotes}
            setNotes={setCashierNotes}
            creating={creatingOrder}
            onAddItem={handleAddCashierItem}
            onChangeQuantity={handleChangeCashierQuantity}
            onSubmit={handleCreateCashierOrder}
          />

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
                placeholder="Cari kode atau nama pelanggan..."
                className="w-full rounded-xl bg-white py-2 pr-8 pl-8 text-xs text-espresso-900 ring-1 ring-cream-200 placeholder:text-coffee-500/70 focus:ring-2 focus:ring-amber-cta focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-coffee-500 hover:text-espresso-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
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
                const canCancel = [
                  'pending_payment',
                  'preparing',
                  'ready',
                ].includes(order.status);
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
                            {order.order_code} • Ambil Mandiri
                          </p>
                          <p className="text-[11px] text-coffee-500">
                            {order.customer_name} •{' '}
                            {order.payment_method === 'qris' ? 'QRIS' : 'Tunai Kasir'}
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
                        <span className="text-[11px] text-coffee-500">
                          Total
                        </span>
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
      )}

      {/* TAB 2: STOK MENU DENGAN SEARCH & FILTER */}
      {activeTab === 'menu' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {STOCK_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStockFilter(f.key)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    stockFilter === f.key
                      ? 'bg-espresso-900 text-white'
                      : 'bg-white text-coffee-700 ring-1 ring-cream-200 hover:bg-cream-100'
                  }`}
                >
                  {f.label} ({stockCounts[f.key]})
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-coffee-500" />
              <input
                type="text"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Cari menu yang habis/tersedia..."
                className="w-full rounded-xl bg-white py-2.5 pr-9 pl-10 text-xs font-medium text-espresso-900 shadow-2xs ring-1 ring-cream-200 placeholder:text-coffee-500/70 focus:ring-2 focus:ring-amber-cta focus:outline-none"
              />
              {stockSearch && (
                <button
                  type="button"
                  onClick={() => setStockSearch('')}
                  aria-label="Hapus pencarian stok"
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-coffee-500 hover:text-espresso-900"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl bg-white p-10 text-center text-xs text-coffee-500 ring-1 ring-cream-200">
              Menu yang dicari tidak ditemukan.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => {
                const toggling = updatingProductId === product.id;
                return (
                  <div
                    key={product.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl bg-white p-3.5 shadow-2xs ring-1 transition ${
                      product.is_available
                        ? 'ring-cream-200'
                        : 'bg-red-50/30 ring-red-200'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-cream-100">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className={`h-full w-full object-cover ${
                              product.is_available ? '' : 'opacity-55 grayscale'
                            }`}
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

          <form onSubmit={handleCreateProduct} className="grid gap-3 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200 sm:grid-cols-2 lg:grid-cols-5">
            <input value={menuForm.name} onChange={(e) => setMenuForm((v) => ({ ...v, name: e.target.value }))} placeholder="Nama menu" className="rounded-xl bg-cream-50 px-3 py-2.5 text-xs ring-1 ring-cream-200" />
            <input value={menuForm.slug} onChange={(e) => setMenuForm((v) => ({ ...v, slug: e.target.value }))} placeholder="Slug, contoh aren-latte" className="rounded-xl bg-cream-50 px-3 py-2.5 text-xs ring-1 ring-cream-200" />
            <select value={menuForm.category_id} onChange={(e) => setMenuForm((v) => ({ ...v, category_id: e.target.value }))} className="rounded-xl bg-cream-50 px-3 py-2.5 text-xs ring-1 ring-cream-200">
              <option value="">Pilih kategori</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <div>
              <label className="mt-1 flex items-center gap-1 text-[11px] text-coffee-500">
                Rp
                <input
                  type="number"
                  min="0"
                  value={menuForm.price}
                  onChange={(e) => setMenuForm((v) => ({ ...v, price: e.target.value }))}
                  placeholder="Harga rupiah"
                  className="w-20 rounded-lg bg-cream-50 px-2 py-1 text-[11px] font-bold text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
                />
              </label>
            </div>
            <button type="submit" disabled={savingMenuId === 'new'} className="cursor-pointer rounded-xl bg-amber-cta px-4 py-2.5 text-xs font-extrabold text-espresso-900">
              {savingMenuId === 'new' ? 'Menambah...' : 'Tambah Menu'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: REKAP PENJUALAN & EXPORT PDF */}
      {activeTab === 'recap' && (
        <div className="space-y-5">
          {/* Controls Bar: Date, Month & Export PDF */}
          <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200 sm:flex-row sm:items-end sm:justify-between">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-coffee-700">
                  <Calendar className="h-3.5 w-3.5 text-caramel-600" />
                  Tanggal Harian
                </label>
                <input
                  type="date"
                  value={recapDate}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    if (!nextDate) return;
                    setRecapDate(nextDate);
                    setRecapMonth(nextDate.slice(0, 7));
                  }}
                  className="w-full rounded-xl bg-cream-50 px-3 py-2 text-xs font-bold text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-coffee-700">
                  <TrendingUp className="h-3.5 w-3.5 text-caramel-600" />
                  Bulan Laporan
                </label>
                <input
                  type="month"
                  value={recapMonth}
                  onChange={(e) => {
                    if (e.target.value) setRecapMonth(e.target.value);
                  }}
                  className="w-full rounded-xl bg-cream-50 px-3 py-2 text-xs font-bold text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={exportingPdf || loadingRecap || !recapData}
              onClick={handleExportPdf}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-cta px-4 py-2.5 text-xs font-extrabold text-espresso-900 shadow-xs transition hover:bg-amber-hover disabled:opacity-60"
            >
              <FileDown className="h-4 w-4" />
              {exportingPdf ? 'Membuat PDF...' : 'Download Laporan PDF'}
            </button>
          </div>

          {loadingRecap && !recapData ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="h-44 animate-pulse rounded-2xl bg-cream-100" />
              <div className="h-44 animate-pulse rounded-2xl bg-cream-100" />
            </div>
          ) : recapData ? (
            <>
              {/* Ringkasan Hari Ini vs Bulan Ini */}
              <div className="grid gap-4 md:grid-cols-2">
                {/* Card Hari Ini */}
                <div className="rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-amber-cta/20 px-3 py-1 text-[11px] font-extrabold text-espresso-900">
                      Penjualan Hari Ini ({formatReadableDate(recapData.date)})
                    </span>
                    <span className="text-xs font-bold text-coffee-500">
                      {recapData.today.confirmed_orders} Order Valid
                    </span>
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-espresso-900">
                    {formatRupiah(recapData.today.total_revenue)}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-cream-100 pt-3 text-xs">
                    <div className="rounded-xl bg-cream-50 p-2.5">
                      <p className="text-[11px] text-coffee-500">Via QRIS</p>
                      <p className="mt-0.5 font-extrabold text-espresso-900">
                        {formatRupiah(recapData.today.qris_revenue)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-cream-50 p-2.5">
                      <p className="text-[11px] text-coffee-500">Tunai Kasir</p>
                      <p className="mt-0.5 font-extrabold text-espresso-900">
                        {formatRupiah(recapData.today.cashier_revenue)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-[11px] text-coffee-500">
                    Selesai: <strong>{recapData.today.completed_orders}</strong>{' '}
                    • Pending Bayar:{' '}
                    <strong>{recapData.today.pending_orders}</strong> • Batal:{' '}
                    <strong>{recapData.today.cancelled_orders}</strong>
                  </p>
                </div>

                {/* Card Bulan Ini */}
                <div className="rounded-2xl bg-espresso-900 p-5 text-white shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold text-amber-cta">
                      Penjualan Bulan ({recapData.month})
                    </span>
                    <span className="text-xs font-bold text-cream-200">
                      {recapData.month_summary.confirmed_orders} Order Valid
                    </span>
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-amber-cta">
                    {formatRupiah(recapData.month_summary.total_revenue)}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3 text-xs">
                    <div className="rounded-xl bg-white/10 p-2.5">
                      <p className="text-[11px] text-cream-200">Via QRIS</p>
                      <p className="mt-0.5 font-extrabold text-white">
                        {formatRupiah(recapData.month_summary.qris_revenue)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/10 p-2.5">
                      <p className="text-[11px] text-cream-200">Tunai Kasir</p>
                      <p className="mt-0.5 font-extrabold text-white">
                        {formatRupiah(recapData.month_summary.cashier_revenue)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-[11px] text-cream-200">
                    Selesai:{' '}
                    <strong>{recapData.month_summary.completed_orders}</strong>{' '}
                    • Pending Bayar:{' '}
                    <strong>{recapData.month_summary.pending_orders}</strong> •
                    Batal:{' '}
                    <strong>{recapData.month_summary.cancelled_orders}</strong>
                  </p>
                </div>
              </div>

              {/* Menu Terlaris & Rekap Harian */}
              <div className="grid gap-4 lg:grid-cols-12">
                {/* Menu Terlaris */}
                <div className="rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200 lg:col-span-5">
                  <h2 className="text-sm font-extrabold text-espresso-900">
                    Menu Terlaris Bulan Ini
                  </h2>
                  {(recapData.top_products_month || []).length === 0 ? (
                    <p className="mt-4 text-xs text-coffee-500">
                      Belum ada penjualan bulan ini.
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-cream-100 text-xs">
                      {recapData.top_products_month.map((item, idx) => (
                        <li
                          key={item.product_name}
                          className="flex items-center justify-between py-2.5"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-cream-100 text-[11px] font-extrabold text-espresso-900">
                              {idx + 1}
                            </span>
                            <div>
                              <p className="font-bold text-espresso-900">
                                {item.product_name}
                              </p>
                              <p className="text-[11px] text-coffee-500">
                                {item.qty_sold} cup terjual
                              </p>
                            </div>
                          </div>
                          <span className="font-extrabold text-caramel-600">
                            {formatRupiah(item.revenue)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Rekap Harian Bulan Ini */}
                <div className="rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200 lg:col-span-7">
                  <h2 className="text-sm font-extrabold text-espresso-900">
                    Rincian Pendapatan Harian ({recapData.month})
                  </h2>
                  {(recapData.daily_breakdown || []).length === 0 ? (
                    <p className="mt-4 text-xs text-coffee-500">
                      Belum ada transaksi terkonfirmasi pada bulan ini.
                    </p>
                  ) : (
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-cream-200 text-[11px] text-coffee-500">
                            <th className="py-2 pr-3 font-bold">Tanggal</th>
                            <th className="py-2 px-3 text-center font-bold">
                              Order
                            </th>
                            <th className="py-2 px-3 text-right font-bold">
                              QRIS
                            </th>
                            <th className="py-2 px-3 text-right font-bold">
                              Kasir
                            </th>
                            <th className="py-2 pl-3 text-right font-bold">
                              Total
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-cream-100">
                          {recapData.daily_breakdown.map((d) => (
                            <tr key={d.date}>
                              <td className="py-2.5 pr-3 font-bold text-espresso-900">
                                {formatReadableDate(d.date)}
                              </td>
                              <td className="py-2.5 px-3 text-center text-coffee-700">
                                {d.orders_count}
                              </td>
                              <td className="py-2.5 px-3 text-right text-coffee-700">
                                {formatRupiah(d.qris_revenue)}
                              </td>
                              <td className="py-2.5 px-3 text-right text-coffee-700">
                                {formatRupiah(d.cashier_revenue)}
                              </td>
                              <td className="py-2.5 pl-3 text-right font-extrabold text-espresso-900">
                                {formatRupiah(d.total_revenue)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
