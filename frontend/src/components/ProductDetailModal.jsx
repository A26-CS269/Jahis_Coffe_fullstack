import { Coffee, Flame, Minus, Plus, ShoppingBag, Snowflake, X, Zap } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatRupiah } from '../services/api.js';
import { getDefaultTemperature, getDrinkTempMode } from '../utils/drinkOptions.js';
import { getProductImageUrl } from '../utils/menuImages.js';

const SUGAR_OPTIONS = ['Normal Sugar', 'Less Sugar', 'No Sugar'];

export default function ProductDetailModal({
  product,
  initialTemperature,
  onClose,
  onDirectOrder,
}) {
  const { user, recovering } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const imageUrl = getProductImageUrl(product);
  const tempMode = getDrinkTempMode(product);

  const [temperature, setTemperature] = useState(
    initialTemperature || getDefaultTemperature(product)
  );
  const [sugar, setSugar] = useState(
    product.slug === 'espresso' ? 'No Sugar' : 'Normal Sugar'
  );
  const [quantity, setQuantity] = useState(1);
  const [itemNote, setItemNote] = useState('');

  function ensureLoggedIn() {
    if (!recovering && !user) {
      showToast('Masuk atau daftar akun dulu untuk mulai memesan.', 'info');
      onClose();
      navigate('/masuk', { state: { from: location.pathname } });
      return false;
    }
    return true;
  }

  function handleAddToCart(e) {
    e.preventDefault();
    if (!ensureLoggedIn()) return;
    const resolvedTemp =
      tempMode === 'both' ? temperature : getDefaultTemperature(product);
    const options = {
      temperature: resolvedTemp,
      sugar: product.slug === 'espresso' ? 'No Sugar' : sugar,
      itemNote: itemNote.trim(),
    };
    addItem(product, quantity, options);
    const label = resolvedTemp === 'Hot' ? 'Panas (Hot)' : 'Dingin (Ice)';
    showToast(`${quantity}x ${product.name} • ${label} ditambahkan ke keranjang`);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-slide-up relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-cream-50 shadow-2xl ring-1 ring-cream-200 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail menu"
          className="absolute top-3.5 right-3.5 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/90 text-espresso-900 shadow-sm backdrop-blur-xs transition hover:bg-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Image Header */}
        <div className="relative flex h-44 w-full shrink-0 items-center justify-center bg-cream-100 sm:h-48">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <Coffee className="h-14 w-14 text-caramel-500/60" />
          )}
          <span className="absolute bottom-3 left-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-espresso-900 shadow-xs backdrop-blur-xs">
            {product.category_name}
          </span>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleAddToCart}
          className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-espresso-900">
                {product.name}
              </h2>
              <span className="shrink-0 text-lg font-extrabold text-caramel-600">
                {formatRupiah(product.price)}
              </span>
            </div>
            {product.description && (
              <p className="mt-1.5 text-xs leading-relaxed text-coffee-700">
                {product.description}
              </p>
            )}
          </div>

          {tempMode === 'both' ? (
            <div>
              <p className="mb-2 text-xs font-bold text-espresso-900">
                Pilih Penyajian (Panas / Dingin)
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setTemperature('Iced')}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold ring-1 transition ${
                    temperature === 'Iced'
                      ? 'bg-espresso-900 text-white ring-espresso-900'
                      : 'bg-white text-coffee-700 ring-cream-200 hover:bg-cream-100'
                  }`}
                >
                  <Snowflake className="h-3.5 w-3.5" />
                  Dingin (Ice)
                </button>
                <button
                  type="button"
                  onClick={() => setTemperature('Hot')}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold ring-1 transition ${
                    temperature === 'Hot'
                      ? 'bg-espresso-900 text-white ring-espresso-900'
                      : 'bg-white text-coffee-700 ring-cream-200 hover:bg-cream-100'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  Panas (Hot)
                </button>
              </div>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-coffee-700 ring-1 ring-cream-200">
              {tempMode === 'hot-only' ? (
                <>
                  <Flame className="h-3.5 w-3.5 text-orange-600" />
                  Disajikan Panas (Hot Only)
                </>
              ) : (
                <>
                  <Snowflake className="h-3.5 w-3.5 text-sky-600" />
                  Disajikan Dingin (Ice Only)
                </>
              )}
            </div>
          )}

          {product.slug !== 'espresso' && (
            <div>
              <p className="mb-2 text-xs font-bold text-espresso-900">
                Takaran Gula
              </p>
              <div className="grid grid-cols-3 gap-2">
                {SUGAR_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSugar(opt)}
                    className={`cursor-pointer rounded-xl px-2 py-2 text-[11px] font-bold ring-1 transition ${
                      sugar === opt
                        ? 'bg-amber-cta/25 text-espresso-900 ring-amber-cta'
                        : 'bg-white text-coffee-700 ring-cream-200 hover:bg-cream-100'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold text-espresso-900">
              Catatan Khusus (Opsional)
            </label>
            <input
              type="text"
              value={itemNote}
              onChange={(e) => setItemNote(e.target.value)}
              placeholder="Contoh: Extra ice, less foam..."
              maxLength={80}
              className="w-full rounded-xl bg-white px-3.5 py-2.5 text-xs text-espresso-900 ring-1 ring-cream-200 placeholder:text-coffee-500/70 focus:ring-2 focus:ring-amber-cta focus:outline-none"
            />
          </div>

          <div className="space-y-3 border-t border-cream-200 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-coffee-700">Jumlah</span>
              <div className="flex items-center gap-2 rounded-xl bg-white p-1 ring-1 ring-cream-200">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-cream-100 text-espresso-900 hover:bg-cream-200"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-7 text-center text-sm font-extrabold text-espresso-900">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-espresso-900 text-white hover:bg-coffee-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-espresso-900 px-3 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-coffee-700 active:scale-[0.99]"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-amber-cta" />
                + Keranjang
              </button>

              {onDirectOrder && (
                <button
                  type="button"
                  onClick={() => {
                    const resolvedTemp =
                      tempMode === 'both'
                        ? temperature
                        : getDefaultTemperature(product);
                    onDirectOrder({
                      temperature: resolvedTemp,
                      sugar: product.slug === 'espresso' ? 'No Sugar' : sugar,
                      quantity,
                      itemNote: itemNote.trim(),
                    });
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-cta px-3 py-3 text-xs font-extrabold text-espresso-900 shadow-sm transition hover:bg-amber-hover active:scale-[0.99]"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Pesan • {formatRupiah(product.price * quantity)}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
