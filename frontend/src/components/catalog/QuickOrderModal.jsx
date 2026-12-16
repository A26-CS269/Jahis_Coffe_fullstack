import {
  Coffee,
  Flame,
  Minus,
  Plus,
  QrCode,
  Snowflake,
  Store,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useStoreStatus } from '../../context/StoreStatusContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatRupiah } from '../../services/api.js';
import { submitOrderAndPay } from '../../services/orderCheckout.js';
import {
  getDefaultTemperature,
  getDrinkTempMode,
} from '../../utils/drinkOptions.js';
import { getProductImageUrl } from '../../utils/menuImages.js';
import {
  StoreNoticeConfirmModal,
  StoreStatusNoticeBox,
} from '../orders/StoreStatusNoticeBox.jsx';

const SUGAR_OPTIONS = ['Normal Sugar', 'Less Sugar', 'No Sugar'];

export default function QuickOrderModal({
  product,
  initialTemperature,
  initialSugar,
  initialQuantity = 1,
  initialNote = '',
  onClose,
}) {
  const { user } = useAuth();
  const { storeStatus } = useStoreStatus();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const imageUrl = getProductImageUrl(product);
  const tempMode = getDrinkTempMode(product);
  const [temperature, setTemperature] = useState(
    initialTemperature || getDefaultTemperature(product)
  );
  const [sugar, setSugar] = useState(
    initialSugar ||
      (product.slug === 'espresso' ? 'No Sugar' : 'Normal Sugar')
  );
  const [quantity, setQuantity] = useState(initialQuantity);
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [notes, setNotes] = useState(initialNote);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showStoreNoticeModal, setShowStoreNoticeModal] = useState(false);

  async function processQuickOrder() {
    const resolvedTemp =
      tempMode === 'both' ? temperature : getDefaultTemperature(product);

    const directItem = {
      ...product,
      quantity,
      options: {
        temperature: resolvedTemp,
        sugar: product.slug === 'espresso' ? 'No Sugar' : sugar,
        itemNote: notes.trim(),
      },
    };

    setSubmitting(true);
    try {
      await submitOrderAndPay({
        customerName,
        notes: '',
        paymentMethod: 'qris',
        items: [directItem],
        showToast,
        onNavigateOrders: (feedbackMsg, extraState = {}) => {
          onClose();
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

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      onClose();
      navigate('/masuk', { state: { from: location.pathname } });
      return;
    }

    if (!customerName.trim()) {
      setErrorMsg('Nama pemesan wajib diisi.');
      return;
    }

    if (storeStatus && storeStatus.effective_status !== 'open') {
      setShowStoreNoticeModal(true);
      return;
    }

    await processQuickOrder();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-slide-up relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-cream-50 shadow-2xl ring-1 ring-cream-200 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-cream-200 bg-white px-5 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-cta/25 text-espresso-900">
              <Zap className="h-4 w-4 text-caramel-600" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-espresso-900">
                Pesan Langsung • Ambil Mandiri
              </h2>
              <p className="text-[11px] text-coffee-500">
                Checkout cepat dengan QRIS otomatis
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pesan langsung"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-cream-100 text-espresso-900 hover:bg-cream-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-5"
        >
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3 ring-1 ring-cream-200">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cream-100">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Coffee className="h-6 w-6 text-caramel-500" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-espresso-900">
                  {product.name}
                </p>
                <p className="text-xs font-bold text-caramel-600">
                  {formatRupiah(product.price)} / cup
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 rounded-xl bg-cream-100 p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white text-espresso-900 shadow-2xs hover:bg-cream-200"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-6 text-center text-xs font-extrabold text-espresso-900">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-espresso-900 text-white hover:bg-coffee-700"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {tempMode === 'both' ? (
              <div>
                <p className="mb-1.5 text-[11px] font-bold text-coffee-700">
                  Penyajian
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTemperature('Iced')}
                    className={`flex cursor-pointer items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold ring-1 transition ${
                      temperature === 'Iced'
                        ? 'bg-espresso-900 text-white ring-espresso-900'
                        : 'bg-white text-coffee-700 ring-cream-200'
                    }`}
                  >
                    <Snowflake className="h-3.5 w-3.5" />
                    Ice
                  </button>
                  <button
                    type="button"
                    onClick={() => setTemperature('Hot')}
                    className={`flex cursor-pointer items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold ring-1 transition ${
                      temperature === 'Hot'
                        ? 'bg-espresso-900 text-white ring-espresso-900'
                        : 'bg-white text-coffee-700 ring-cream-200'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" />
                    Hot
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <p className="mb-1.5 text-[11px] font-bold text-coffee-700">
                  Penyajian
                </p>
                <div className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-coffee-700 ring-1 ring-cream-200">
                  {tempMode === 'hot-only' ? (
                    <>
                      <Flame className="h-3.5 w-3.5 text-orange-600" />
                      Hot Only
                    </>
                  ) : (
                    <>
                      <Snowflake className="h-3.5 w-3.5 text-sky-600" />
                      Ice Only
                    </>
                  )}
                </div>
              </div>
            )}

            {product.slug !== 'espresso' && (
              <div>
                <p className="mb-1.5 text-[11px] font-bold text-coffee-700">
                  Takaran Gula
                </p>
                <select
                  value={sugar}
                  onChange={(e) => setSugar(e.target.value)}
                  className="w-full cursor-pointer rounded-xl bg-white px-3 py-2 text-xs font-bold text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
                >
                  {SUGAR_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-cream-200">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-coffee-700">
                Nama Pemesan (Dipanggil Saat Siap)
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Budi"
                className="w-full rounded-xl bg-cream-50 px-3 py-2 text-xs text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-coffee-700">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Extra ice, less foam..."
                maxLength={80}
                className="w-full rounded-xl bg-cream-50 px-3 py-2 text-xs text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
              />
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-cream-50 px-3 py-2.5 text-[11px] text-coffee-700 ring-1 ring-cream-200/80">
              <Store className="mt-0.5 h-3.5 w-3.5 shrink-0 text-caramel-600" />
              <span>
                <strong>Ambil Mandiri:</strong> Tanpa nomor meja. Cek halaman{' '}
                <strong>Pesanan</strong> untuk melihat apakah kopi sudah jadi
                dan siap diambil di bar.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-amber-cta/15 p-3.5 ring-1 ring-amber-cta">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-espresso-900 shadow-2xs">
              <QrCode className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-espresso-900">
                Pembayaran QRIS JahisCoffee
              </p>
              <p className="text-[10px] text-coffee-700">
                Pesanan mandiri menggunakan QRIS. Mau bayar Cash? Pesan langsung
                di kasir.
              </p>
            </div>
          </div>

          <StoreStatusNoticeBox storeStatus={storeStatus} />

          {errorMsg && (
            <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-xl bg-amber-cta py-3.5 text-xs font-extrabold text-espresso-900 shadow-sm transition hover:bg-amber-hover disabled:opacity-60 sm:text-sm"
          >
            {submitting
              ? 'Membuka QRIS...'
              : !user
              ? 'Masuk untuk Memesan'
              : `Bayar QRIS Sekarang • ${formatRupiah(
                  product.price * quantity
                )}`}
          </button>
        </form>

        {showStoreNoticeModal && (
          <StoreNoticeConfirmModal
            storeStatus={storeStatus}
            onCancel={() => setShowStoreNoticeModal(false)}
            onConfirm={() => {
              setShowStoreNoticeModal(false);
              processQuickOrder();
            }}
          />
        )}
      </div>
    </div>
  );
}
