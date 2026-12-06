import {
  Coffee,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Store,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { apiRequest, formatRupiah, loadMidtransSnap } from '../services/api.js';

const QUICK_TABLES = ['01', '02', '03', '04', '05', '06', 'Take Away'];

export default function CartPage() {
  const { user } = useAuth();
  const {
    items,
    totalItems,
    totalAmount,
    updateQuantity,
    removeItem,
    clearCart,
    saveGuestOrderCode,
  } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [tableNumber, setTableNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('qris');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  function buildCombinedNotes() {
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
    if (notes.trim()) parts.push(notes.trim());
    return parts.join(' — ').slice(0, 500);
  }

  function buildAggregatedOrderItems() {
    const grouped = new Map();
    for (const item of items) {
      grouped.set(item.id, (grouped.get(item.id) || 0) + item.quantity);
    }
    return Array.from(grouped.entries()).map(([product_id, quantity]) => ({
      product_id,
      quantity,
    }));
  }

  async function handleCheckout(e) {
    e.preventDefault();
    setErrorMsg('');

    if (!customerName.trim() || !tableNumber.trim()) {
      setErrorMsg('Nama pemesan dan nomor meja wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const orderRes = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer_name: customerName.trim(),
          table_number: tableNumber.trim(),
          notes: buildCombinedNotes(),
          payment_method: paymentMethod,
          items: buildAggregatedOrderItems(),
        }),
      });

      const createdOrder = orderRes.data;
      if (createdOrder?.order_code) {
        saveGuestOrderCode(createdOrder.order_code);
      }

      // Bersihkan keranjang segera setelah order tercatat agar tidak terjadi duplikasi
      clearCart();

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
                onSuccess: () => navigate('/pesanan'),
                onPending: () => navigate('/pesanan'),
                onError: () => navigate('/pesanan'),
                onClose: () => navigate('/pesanan'),
              });
              return;
            }
          } catch {
            if (redirect_url) {
              window.open(redirect_url, '_blank', 'noopener,noreferrer');
            }
          }
        } catch (snapErr) {
          showToast(
            snapErr.message ||
              'Pesanan dibuat, tetapi QRIS gagal dimuat. Silakan coba bayar ulang di halaman Pesanan.',
            'info'
          );
          navigate('/pesanan', {
            state: { feedback: snapErr.message },
          });
          return;
        }
      } else {
        showToast('Pesanan berhasil dibuat! Silakan selesaikan pembayaran di kasir.');
      }

      navigate('/pesanan');
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memproses pesanan.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-caramel-600 uppercase">
            Checkout Meja
          </p>
          <h1 className="font-display text-2xl font-bold text-espresso-900 sm:text-3xl">
            Keranjang Saya
          </h1>
        </div>
        <Link
          to="/menu"
          className="rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-caramel-600 ring-1 ring-cream-200 transition hover:bg-cream-100"
        >
          + Tambah Menu
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl bg-white px-6 py-16 text-center shadow-xs ring-1 ring-cream-200">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cream-100 text-coffee-700">
            <ShoppingBag className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-base font-extrabold text-espresso-900">
            Keranjang Masih Kosong
          </h2>
          <p className="mt-1 max-w-xs text-xs text-coffee-500">
            Yuk pilih kopi arabika, matcha, atau milkshake favoritmu terlebih dahulu!
          </p>
          <Link
            to="/menu"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-amber-cta px-6 py-3 text-xs font-extrabold text-espresso-900 shadow transition hover:bg-amber-hover"
          >
            Jelajahi Menu
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleCheckout}
          className="grid gap-6 lg:grid-cols-12 lg:items-start"
        >
          {/* Left Column: Cart Items + Table Details */}
          <div className="space-y-5 lg:col-span-7">
            {/* Item List */}
            <div className="space-y-3">
              {items.map((item) => {
                const key = item.cartKey || item.id;
                const specs = item.options
                  ? [
                      item.options.temperature,
                      item.options.sugar,
                      item.options.itemNote,
                    ]
                      .filter(Boolean)
                      .join(' • ')
                  : '';

                return (
                  <div
                    key={key}
                    className="flex items-center gap-3.5 rounded-2xl bg-white p-3.5 shadow-2xs ring-1 ring-cream-200 sm:p-4"
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cream-100">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Coffee className="h-6 w-6 text-caramel-500/70" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-extrabold text-espresso-900">
                        {item.name}
                      </h3>
                      {specs && (
                        <p className="mt-0.5 truncate text-[11px] font-medium text-coffee-500">
                          {specs}
                        </p>
                      )}
                      <p className="mt-1 text-xs font-bold text-caramel-600">
                        {formatRupiah(item.price)} × {item.quantity} ={' '}
                        <span className="text-espresso-900">
                          {formatRupiah(item.price * item.quantity)}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(key, -1)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-cream-100 text-espresso-900 hover:bg-cream-200"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-extrabold text-espresso-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(key, 1)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-espresso-900 text-white hover:bg-coffee-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(key)}
                        aria-label="Hapus item"
                        className="ml-1 cursor-pointer rounded-lg p-1.5 text-coffee-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Detail Meja */}
            <div className="space-y-4 rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200">
              <h2 className="text-sm font-extrabold text-espresso-900">
                Detail Pemesanan Meja
              </h2>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-coffee-700">
                    Nama Pemesan
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Budi"
                    className="w-full rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-coffee-700">
                    Nomor Meja / Take Away
                  </label>
                  <input
                    type="text"
                    required
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="Contoh: 05 atau Take Away"
                    className="w-full rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-bold text-coffee-500">
                  Pilih Cepat Meja:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TABLES.map((tbl) => (
                    <button
                      key={tbl}
                      type="button"
                      onClick={() => setTableNumber(tbl)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold ring-1 transition ${
                        tableNumber === tbl
                          ? 'bg-espresso-900 text-white ring-espresso-900'
                          : 'bg-cream-50 text-coffee-700 ring-cream-200 hover:bg-cream-100'
                      }`}
                    >
                      {tbl === 'Take Away' ? tbl : `Meja ${tbl}`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-coffee-700">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Less sugar, extra ice, pisah sedotan..."
                  className="w-full rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Payment & Sticky Summary */}
          <div className="space-y-4 lg:sticky lg:top-24 lg:col-span-5">
            <div className="space-y-3 rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200">
              <h2 className="text-sm font-extrabold text-espresso-900">
                Metode Pembayaran
              </h2>

              <button
                type="button"
                onClick={() => setPaymentMethod('qris')}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl p-3.5 text-left ring-1 transition ${
                  paymentMethod === 'qris'
                    ? 'bg-amber-cta/15 ring-amber-cta'
                    : 'bg-cream-50 ring-cream-200 hover:bg-cream-100'
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-espresso-900 shadow-2xs">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-espresso-900">
                    QRIS Instan (Midtrans Snap)
                  </p>
                  <p className="text-[11px] text-coffee-500">
                    GoPay, OVO, Dana, ShopeePay, BCA &amp; semua m-banking
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cashier')}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl p-3.5 text-left ring-1 transition ${
                  paymentMethod === 'cashier'
                    ? 'bg-amber-cta/15 ring-amber-cta'
                    : 'bg-cream-50 ring-cream-200 hover:bg-cream-100'
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-espresso-900 shadow-2xs">
                  <Store className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-espresso-900">
                    Bayar di Kasir
                  </p>
                  <p className="text-[11px] text-coffee-500">
                    Tunai atau kartu debit/kredit langsung di meja kasir
                  </p>
                </div>
              </button>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                {errorMsg}
              </div>
            )}

            <div className="rounded-2xl bg-espresso-900 p-5 text-white shadow-lg">
              <div className="space-y-2 border-b border-white/10 pb-3 text-xs text-cream-200">
                <div className="flex justify-between">
                  <span>Jumlah Minuman</span>
                  <span className="font-bold text-white">{totalItems} cup</span>
                </div>
                <div className="flex justify-between">
                  <span>Biaya Layanan</span>
                  <span className="font-bold text-emerald-300">Gratis</span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs font-medium text-cream-100">
                  Total Pembayaran
                </span>
                <span className="text-xl font-extrabold text-amber-cta">
                  {formatRupiah(totalAmount)}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-4 w-full cursor-pointer rounded-xl bg-amber-cta py-3.5 text-xs font-extrabold text-espresso-900 shadow transition hover:bg-amber-hover active:scale-[0.99] disabled:opacity-60 sm:text-sm"
              >
                {submitting
                  ? 'Memproses Pesanan...'
                  : paymentMethod === 'qris'
                  ? 'Bayar Sekarang dengan QRIS'
                  : 'Buat Pesanan (Bayar di Kasir)'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
