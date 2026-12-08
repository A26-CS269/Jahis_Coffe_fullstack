import { Coffee, Flame, Minus, Plus, ShoppingBag, Snowflake, Star, Zap } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatRupiah } from '../services/api.js';
import {
  buildDefaultDrinkOptions,
  getDefaultTemperature,
  getDrinkTempMode,
} from '../utils/drinkOptions.js';
import { getProductImageUrl } from '../utils/menuImages.js';
import ProductDetailModal from './ProductDetailModal.jsx';
import QuickOrderModal from './QuickOrderModal.jsx';

export default function ProductCard({ product }) {
  const { user, recovering } = useAuth();
  const { items, addItem, updateQuantity, getProductQuantity } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showDetail, setShowDetail] = useState(false);
  const [showQuickOrder, setShowQuickOrder] = useState(false);

  const imageUrl = getProductImageUrl(product);
  const tempMode = getDrinkTempMode(product);
  const [selectedTemp, setSelectedTemp] = useState(() =>
    getDefaultTemperature(product)
  );

  const totalQtyInCart = getProductQuantity(product.id);
  const activeTemp = tempMode === 'both' ? selectedTemp : getDefaultTemperature(product);
  const matchingLine = items.find(
    (i) =>
      i.id === product.id &&
      (i.options?.temperature || 'Iced') === activeTemp
  );
  const activeTempQty = getProductQuantity(product.id, activeTemp);

  function ensureLoggedIn() {
    if (!recovering && !user) {
      showToast('Masuk atau daftar akun dulu untuk mulai memesan.', 'info');
      navigate('/masuk', { state: { from: location.pathname } });
      return false;
    }
    return true;
  }

  function handleQuickAdd(e) {
    e.stopPropagation();
    if (!ensureLoggedIn()) return;
    const options = buildDefaultDrinkOptions(product, activeTemp);
    addItem(product, 1, options);
    const label = options.temperature === 'Hot' ? 'Panas (Hot)' : 'Dingin (Ice)';
    showToast(`${product.name} • ${label} ditambahkan ke keranjang`);
  }

  function handleDecrement(e) {
    e.stopPropagation();
    if (matchingLine) {
      updateQuantity(matchingLine.cartKey, -1);
    } else {
      updateQuantity(product.id, -1);
    }
  }

  return (
    <>
      <article className="group flex flex-col justify-between rounded-2xl bg-white p-3 shadow-xs ring-1 ring-cream-200/80 transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-3.5">
        <div>
          <button
            type="button"
            onClick={() => setShowDetail(true)}
            className="relative mb-3 flex aspect-[4/3] w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-cream-100 text-left"
          >
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={product.name}
                loading="lazy"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            ) : (
              <Coffee className="h-10 w-10 text-caramel-500/60" />
            )}

            {product.is_favorite && (
              <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-espresso-900/85 px-2 py-0.5 text-[10px] font-bold text-amber-cta backdrop-blur-xs">
                <Star className="h-2.5 w-2.5 fill-amber-cta" />
                Favorit
              </span>
            )}

            {totalQtyInCart > 0 && (
              <span className="absolute top-2 right-2 rounded-full bg-amber-cta px-2 py-0.5 text-[11px] font-extrabold text-espresso-900 shadow">
                {totalQtyInCart}x
              </span>
            )}
          </button>

          <div className="flex items-center justify-between gap-1.5">
            <span className="inline-block truncate rounded-md bg-cream-100 px-2 py-0.5 text-[10px] font-semibold text-coffee-700">
              {product.category_name}
            </span>

            {tempMode === 'hot-only' && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-orange-800">
                <Flame className="h-2.5 w-2.5" />
                Hot
              </span>
            )}
            {tempMode === 'ice-only' && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-800">
                <Snowflake className="h-2.5 w-2.5" />
                Ice
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowDetail(true)}
            className="mt-1.5 block w-full cursor-pointer text-left"
          >
            <h3 className="line-clamp-1 text-sm font-extrabold text-espresso-900 transition group-hover:text-caramel-600 sm:text-[15px]">
              {product.name}
            </h3>
            {product.description && (
              <p className="mt-1 line-clamp-2 min-h-[2rem] text-[11px] leading-relaxed text-coffee-500">
                {product.description}
              </p>
            )}
          </button>
        </div>

        <div className="mt-2.5 space-y-2 border-t border-cream-100 pt-2.5">
          {/* Pilihan Ice / Hot langsung di kartu untuk menu yang tersedia keduanya */}
          {tempMode === 'both' && (
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-cream-100/80 p-0.5">
              <button
                type="button"
                onClick={() => setSelectedTemp('Iced')}
                className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg py-1 text-[10px] font-bold transition ${
                  selectedTemp === 'Iced'
                    ? 'bg-white text-sky-800 shadow-2xs ring-1 ring-sky-200'
                    : 'text-coffee-500 hover:text-espresso-900'
                }`}
              >
                <Snowflake className="h-3 w-3" />
                Ice
              </button>
              <button
                type="button"
                onClick={() => setSelectedTemp('Hot')}
                className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg py-1 text-[10px] font-bold transition ${
                  selectedTemp === 'Hot'
                    ? 'bg-white text-orange-800 shadow-2xs ring-1 ring-orange-200'
                    : 'text-coffee-500 hover:text-espresso-900'
                }`}
              >
                <Flame className="h-3 w-3" />
                Hot
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-1.5">
            <span className="whitespace-nowrap text-[13px] font-extrabold text-espresso-900 sm:text-sm">
              {formatRupiah(product.price)}
            </span>

            {activeTempQty > 0 && (
              <div className="flex shrink-0 items-center gap-1 rounded-xl bg-cream-100 p-0.5">
                <button
                  type="button"
                  onClick={handleDecrement}
                  aria-label={`Kurangi ${product.name}`}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-white text-espresso-900 shadow-2xs transition hover:bg-cream-200"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="min-w-4 text-center text-[11px] font-extrabold text-espresso-900">
                  {activeTempQty}
                </span>
                <button
                  type="button"
                  onClick={handleQuickAdd}
                  aria-label={`Tambah ${product.name}`}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-espresso-900 text-white transition hover:bg-coffee-700"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleQuickAdd}
              className="inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-cream-100 px-2 py-2 text-[11px] font-bold text-espresso-900 transition hover:bg-cream-200 active:scale-95"
            >
              <ShoppingBag className="h-3 w-3 shrink-0" />
              <span>+ Keranjang</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (!ensureLoggedIn()) return;
                setShowQuickOrder(true);
              }}
              className="inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-amber-cta px-2 py-2 text-[11px] font-extrabold text-espresso-900 shadow-2xs transition hover:bg-amber-hover active:scale-95"
            >
              <Zap className="h-3 w-3 shrink-0" />
              <span>Pesan</span>
            </button>
          </div>
        </div>
      </article>

      {showDetail && (
        <ProductDetailModal
          product={product}
          initialTemperature={activeTemp}
          onClose={() => setShowDetail(false)}
          onDirectOrder={(opts) => {
            if (!ensureLoggedIn()) return;
            setShowDetail(false);
            setSelectedTemp(opts.temperature);
            setShowQuickOrder(opts);
          }}
        />
      )}

      {showQuickOrder && (
        <QuickOrderModal
          product={product}
          initialTemperature={
            typeof showQuickOrder === 'object'
              ? showQuickOrder.temperature
              : activeTemp
          }
          initialSugar={
            typeof showQuickOrder === 'object' ? showQuickOrder.sugar : undefined
          }
          initialQuantity={
            typeof showQuickOrder === 'object' ? showQuickOrder.quantity : 1
          }
          initialNote={
            typeof showQuickOrder === 'object' ? showQuickOrder.itemNote : ''
          }
          onClose={() => setShowQuickOrder(false)}
        />
      )}
    </>
  );
}
