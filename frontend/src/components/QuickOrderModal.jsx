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
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatRupiah } from '../services/api.js';
import { QUICK_TABLES, submitOrderAndPay } from '../services/orderCheckout.js';
import { getDefaultTemperature, getDrinkTempMode } from '../utils/drinkOptions.js';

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
  const { saveGuestOrderCode } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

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
  const [tableNumber, setTableNumber] = useState('');
  const [notes, setNotes] = useState(initialNote);
  const [paymentMethod, setPaymentMethod] = useState('qris');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');

    if (!customerName.trim() || !tableNumber.trim()) {
      setErrorMsg('Nama pemesan dan nomor meja wajib diisi.');
      return;
    }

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
        tableNumber,
        notes: '',
        paymentMethod,
        items: [directItem],
        saveGuestOrderCode,
        showToast,
        onNavigateOrders: (feedbackMsg) => {
          onClose();
          navigate(
            '/pesanan',
            feedbackMsg ? { state: { feedback: feedbackMsg } } : undefined
          );
        },
      });
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memproses pesanan.');
    } finally {
      setSubmitting(false);
    }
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
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-cream-200 bg-white px-5 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-cta/25 text-espresso-900">
              <Zap className="h-4 w-4 text-caramel-600" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-espresso-900">
                Pesan Langsung
              </h2>
              <p className="text-[11px] text-coffee-500">
                Checkout cepat tanpa masuk keranjang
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
          {/* Selected Product Summary */}
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3 ring-1 ring-cream-200">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cream-100">
                {product.image_url ? (
                  <img
                    src={product.image_url}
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

          {/* Hot / Ice + Sugar */}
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

          {/* Nama & Meja */}
          <div className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-cream-200">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-coffee-700">
                  Nama Pemesan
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
                  Nomor Meja / Take Away
                </label>
                <input
                  type="text"
                  required
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder="Contoh: 05 / Take Away"
                  className="w-full rounded-xl bg-cream-50 px-3 py-2 text-xs text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_TABLES.map((tbl) => (
                <button
                  key={tbl}
                  type="button"
                  onClick={() => setTableNumber(tbl)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-bold ring-1 transition ${
                    tableNumber === tbl
                      ? 'bg-espresso-900 text-white ring-espresso-900'
                      : 'bg-cream-50 text-coffee-700 ring-cream-200 hover:bg-cream-100'
                  }`}
                >
                  {tbl === 'Take Away' ? tbl : `Meja ${tbl}`}
                </button>
              ))}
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
          </div>

          {/* Metode Pembayaran */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPaymentMethod('qris')}
              className={`flex cursor-pointer items-center gap-2 rounded-xl p-3 text-left ring-1 transition ${
                paymentMethod === 'qris'
                  ? 'bg-amber-cta/15 ring-amber-cta'
                  : 'bg-white ring-cream-200'
              }`}
            >
              <QrCode className="h-4 w-4 shrink-0 text-espresso-900" />
              <div>
                <p className="text-xs font-extrabold text-espresso-900">QRIS</p>
                <p className="text-[10px] text-coffee-500">Scan instan</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('cashier')}
              className={`flex cursor-pointer items-center gap-2 rounded-xl p-3 text-left ring-1 transition ${
                paymentMethod === 'cashier'
                  ? 'bg-amber-cta/15 ring-amber-cta'
                  : 'bg-white ring-cream-200'
              }`}
            >
              <Store className="h-4 w-4 shrink-0 text-espresso-900" />
              <div>
                <p className="text-xs font-extrabold text-espresso-900">Kasir</p>
                <p className="text-[10px] text-coffee-500">Tunai / EDC</p>
              </div>
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
              {errorMsg}
            </div>
          )}

          {/* Checkout CTA */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-xl bg-amber-cta py-3.5 text-xs font-extrabold text-espresso-900 shadow-sm transition hover:bg-amber-hover disabled:opacity-60 sm:text-sm"
          >
            {submitting
              ? 'Memproses Pesanan...'
              : `${
                  paymentMethod === 'qris'
                    ? 'Bayar QRIS Sekarang'
                    : 'Pesan Sekarang (Bayar di Kasir)'
                } • ${formatRupiah(product.price * quantity)}`}
          </button>
        </form>
      </div>
    </div>
  );
}
