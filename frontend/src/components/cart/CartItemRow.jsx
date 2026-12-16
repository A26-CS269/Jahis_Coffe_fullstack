import {
  Coffee,
  Flame,
  Minus,
  Plus,
  Snowflake,
  Trash2,
} from 'lucide-react';
import { formatRupiah } from '../../services/api.js';
import { getDrinkTempMode } from '../../utils/drinkOptions.js';
import { getProductImageUrl } from '../../utils/menuImages.js';

export default function CartItemRow({
  item,
  onUpdateQuantity,
  onUpdateTemperature,
  onRemove,
}) {
  const key = item.cartKey || item.id;
  const itemImageUrl = getProductImageUrl(item);
  const tempMode = getDrinkTempMode(item);

  return (
    <div className="flex items-center gap-3.5 rounded-2xl bg-white p-3.5 shadow-2xs ring-1 ring-cream-200 sm:p-4">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cream-100">
        {itemImageUrl ? (
          <img
            src={itemImageUrl}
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
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {tempMode === 'both' ? (
            <div className="inline-flex rounded-lg bg-cream-100 p-0.5">
              <button
                type="button"
                onClick={() => onUpdateTemperature(key, 'Iced')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                  (item.options?.temperature || 'Iced') === 'Iced'
                    ? 'bg-white text-sky-800 shadow-2xs'
                    : 'text-coffee-500 hover:text-espresso-900'
                }`}
              >
                <Snowflake className="h-2.5 w-2.5" />
                Ice
              </button>
              <button
                type="button"
                onClick={() => onUpdateTemperature(key, 'Hot')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                  item.options?.temperature === 'Hot'
                    ? 'bg-white text-orange-800 shadow-2xs'
                    : 'text-coffee-500 hover:text-espresso-900'
                }`}
              >
                <Flame className="h-2.5 w-2.5" />
                Hot
              </button>
            </div>
          ) : (
            <span className="rounded-md bg-cream-100 px-2 py-0.5 text-[10px] font-bold text-coffee-700">
              {tempMode === 'hot-only' ? 'Hot' : 'Ice'}
            </span>
          )}
          {item.options?.sugar && (
            <span className="text-[11px] font-medium text-coffee-500">
              {item.options.sugar}
            </span>
          )}
          {item.options?.itemNote && (
            <span className="truncate text-[11px] font-medium text-coffee-500">
              • {item.options.itemNote}
            </span>
          )}
        </div>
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
          onClick={() => onUpdateQuantity(key, -1)}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-cream-100 text-espresso-900 hover:bg-cream-200"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-6 text-center text-xs font-extrabold text-espresso-900">
          {item.quantity}
        </span>
        <button
          type="button"
          onClick={() => onUpdateQuantity(key, 1)}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-espresso-900 text-white hover:bg-coffee-700"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onRemove(key)}
          aria-label="Hapus item"
          className="ml-1 cursor-pointer rounded-lg p-1.5 text-coffee-500 hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
