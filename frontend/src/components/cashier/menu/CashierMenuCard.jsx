import {
  CheckCircle2,
  Coffee,
  PencilLine,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import { formatRupiah } from '../../../services/api.js';
import { getProductImageUrl } from '../../../utils/menuImages.js';

export default function CashierMenuCard({
  product,
  togglingStock,
  togglingFavorite,
  onToggleAvailability,
  onToggleFavorite,
  onEdit,
  onDelete,
}) {
  const imgUrl = getProductImageUrl(product);

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl bg-white p-4 shadow-2xs ring-1 transition ${
        product.is_available
          ? 'ring-cream-200 hover:shadow-xs'
          : 'bg-red-50/25 ring-red-200'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cream-100 ring-1 ring-cream-200/60">
          {imgUrl ? (
            <img
              src={imgUrl}
              alt={product.name}
              loading="lazy"
              className={`h-full w-full object-cover ${
                product.is_available ? '' : 'opacity-50 grayscale'
              }`}
            />
          ) : (
            <Coffee className="h-6 w-6 text-caramel-500" />
          )}
          {product.is_favorite && (
            <span
              title="Menu Favorit"
              className="absolute top-1 left-1 flex h-4 w-4 items-center justify-center rounded-full bg-espresso-900/90 text-amber-cta"
            >
              <Star className="h-2.5 w-2.5 fill-amber-cta" />
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate rounded-md bg-cream-100 px-2 py-0.5 text-[10px] font-semibold text-coffee-700">
              {product.category_name || 'Tanpa Kategori'}
            </span>
            <span className="shrink-0 text-xs font-extrabold text-caramel-600">
              {formatRupiah(product.price)}
            </span>
          </div>

          <h3 className="mt-1 truncate text-sm font-extrabold text-espresso-900">
            {product.name}
          </h3>

          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-coffee-500">
            {product.description || (
              <span className="italic opacity-75">
                Belum ada deskripsi menu
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-cream-100 pt-3">
        <button
          type="button"
          disabled={togglingStock}
          onClick={() => onToggleAvailability(product)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-extrabold transition disabled:opacity-60 ${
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

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={togglingFavorite}
            onClick={() => onToggleFavorite(product)}
            title={
              product.is_favorite
                ? 'Hapus dari Favorit'
                : 'Jadikan Menu Favorit'
            }
            aria-label={
              product.is_favorite
                ? `Hapus ${product.name} dari favorit`
                : `Jadikan ${product.name} favorit`
            }
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl ring-1 transition disabled:opacity-50 ${
              product.is_favorite
                ? 'bg-amber-cta/20 text-espresso-900 ring-amber-cta'
                : 'bg-cream-50 text-coffee-500 ring-cream-200 hover:bg-cream-100 hover:text-espresso-900'
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${
                product.is_favorite ? 'fill-amber-cta text-amber-cta' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => onEdit(product)}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl bg-cream-100 px-2.5 text-[11px] font-bold text-espresso-900 transition hover:bg-cream-200"
          >
            <PencilLine className="h-3.5 w-3.5" />
            Edit
          </button>

          <button
            type="button"
            onClick={() => onDelete(product)}
            title="Hapus menu"
            aria-label={`Hapus ${product.name}`}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-cream-50 text-coffee-500 ring-1 ring-cream-200 transition hover:bg-red-50 hover:text-red-600 hover:ring-red-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
