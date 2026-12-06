import { Coffee, Minus, Plus, Star } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatRupiah } from '../services/api.js';
import ProductDetailModal from './ProductDetailModal.jsx';

export default function ProductCard({ product }) {
  const { addItem, updateQuantity, getProductQuantity } = useCart();
  const { showToast } = useToast();
  const [showDetail, setShowDetail] = useState(false);

  const qtyInCart = getProductQuantity(product.id);

  function handleQuickAdd(e) {
    e.stopPropagation();
    addItem(product, 1);
    showToast(`${product.name} ditambahkan ke keranjang`);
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
            {product.image_url ? (
              <img
                src={product.image_url}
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

            {qtyInCart > 0 && (
              <span className="absolute top-2 right-2 rounded-full bg-amber-cta px-2 py-0.5 text-[11px] font-extrabold text-espresso-900 shadow">
                {qtyInCart}x
              </span>
            )}
          </button>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-block rounded-md bg-cream-100 px-2 py-0.5 text-[10px] font-semibold text-coffee-700">
              {product.category_name}
            </span>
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

        <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-cream-100 pt-2.5">
          <span className="whitespace-nowrap text-[13px] font-extrabold text-espresso-900 sm:text-sm">
            {formatRupiah(product.price)}
          </span>

          {qtyInCart > 0 ? (
            <div className="flex shrink-0 items-center gap-1 rounded-xl bg-cream-100 p-0.5 sm:gap-1.5">
              <button
                type="button"
                onClick={() => updateQuantity(product.id, -1)}
                aria-label={`Kurangi ${product.name}`}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white text-espresso-900 shadow-2xs transition hover:bg-cream-200"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-4 text-center text-xs font-extrabold text-espresso-900">
                {qtyInCart}
              </span>
              <button
                type="button"
                onClick={handleQuickAdd}
                aria-label={`Tambah ${product.name}`}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-espresso-900 text-white transition hover:bg-coffee-700"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleQuickAdd}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-espresso-900 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-coffee-700 active:scale-95 sm:px-3 sm:text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah
            </button>
          )}
        </div>
      </article>

      {showDetail && (
        <ProductDetailModal
          product={product}
          onClose={() => setShowDetail(false)}
        />
      )}
    </>
  );
}
