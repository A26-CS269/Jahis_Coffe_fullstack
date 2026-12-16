import { ShoppingBag, Store } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CartItemRow from '../components/cart/CartItemRow.jsx';
import CartSummaryPanel from '../components/cart/CartSummaryPanel.jsx';
import { StoreNoticeConfirmModal } from '../components/orders/StoreStatusNoticeBox.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useStoreStatus } from '../context/StoreStatusContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { submitOrderAndPay } from '../services/orderCheckout.js';

export default function CartPage() {
  const { user } = useAuth();
  const { storeStatus } = useStoreStatus();
  const {
    items,
    totalItems,
    totalAmount,
    updateQuantity,
    updateItemTemperature,
    removeItem,
    clearCart,
  } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showStoreNoticeModal, setShowStoreNoticeModal] = useState(false);

  async function processCheckout() {
    setSubmitting(true);
    try {
      await submitOrderAndPay({
        customerName,
        notes,
        paymentMethod: 'qris',
        items,
        onOrderCreated: () => clearCart(),
        showToast,
        onNavigateOrders: (feedbackMsg, extraState = {}) => {
          const nextState = {
            ...(feedbackMsg ? { feedback: feedbackMsg } : {}),
            ...extraState,
          };
          navigate(
            '/pesanan',
            Object.keys(nextState).length > 0 ? { state: nextState } : undefined
          );
        },
      });
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memproses pesanan.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCheckout(e) {
    e.preventDefault();
    setErrorMsg('');

    if (!customerName.trim()) {
      setErrorMsg('Nama pemesan wajib diisi.');
      return;
    }

    if (storeStatus && storeStatus.effective_status !== 'open') {
      setShowStoreNoticeModal(true);
      return;
    }

    await processCheckout();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-caramel-600 uppercase">
            Checkout • Ambil Mandiri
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
            Yuk pilih kopi arabika, matcha, atau milkshake favoritmu terlebih
            dahulu!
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
          <div className="space-y-5 lg:col-span-7">
            <div className="space-y-3">
              {items.map((item) => (
                <CartItemRow
                  key={item.cartKey || item.id}
                  item={item}
                  onUpdateQuantity={updateQuantity}
                  onUpdateTemperature={updateItemTemperature}
                  onRemove={removeItem}
                />
              ))}
            </div>

            <div className="space-y-4 rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200">
              <h2 className="text-sm font-extrabold text-espresso-900">
                Informasi Pengambilan Mandiri
              </h2>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-coffee-700">
                  Nama Pemesan (Untuk Panggilan di Counter)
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

              <div className="flex items-start gap-2.5 rounded-xl bg-cream-50 px-3.5 py-3 text-[11px] text-coffee-700 ring-1 ring-cream-200/80">
                <Store className="mt-0.5 h-4 w-4 shrink-0 text-caramel-600" />
                <span>
                  <strong>Sistem Ambil Mandiri:</strong> JahisCoffee tidak
                  memakai nomor meja. Setelah bayar QRIS, pantau halaman{' '}
                  <strong>Pesanan</strong> — jika status sudah{' '}
                  <strong>Sudah Jadi!</strong>, silakan langsung ambil kopimu di
                  counter bar.
                </span>
              </div>
            </div>
          </div>

          <CartSummaryPanel
            totalItems={totalItems}
            totalAmount={totalAmount}
            submitting={submitting}
            errorMsg={errorMsg}
            storeStatus={storeStatus}
          />
        </form>
      )}

      {showStoreNoticeModal && (
        <StoreNoticeConfirmModal
          storeStatus={storeStatus}
          onCancel={() => setShowStoreNoticeModal(false)}
          onConfirm={() => {
            setShowStoreNoticeModal(false);
            processCheckout();
          }}
        />
      )}
    </div>
  );
}
