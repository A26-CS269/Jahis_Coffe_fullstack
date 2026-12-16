import { Flame, Minus, Plus, Snowflake, Trash2 } from 'lucide-react';
import { formatRupiah } from '../../../services/api.js';
import { getDrinkTempMode } from '../../../utils/drinkOptions.js';

const SUGAR_CHOICES = ['Normal Sugar', 'Less Sugar', 'No Sugar'];

export default function CashierPosCartList({
  items,
  total,
  totalCups,
  onChangeQuantity,
  onUpdateItemOption,
}) {
  if (items.length === 0) return null;

  return (
    <div className="divide-y divide-cream-200/60 rounded-2xl bg-cream-50 p-3.5 ring-1 ring-cream-200">
      {items.map((item) => {
        const tempMode = getDrinkTempMode(item);
        const currentTemp =
          item.options?.temperature ||
          (tempMode === 'hot-only' ? 'Hot' : 'Iced');
        const currentSugar =
          item.options?.sugar ||
          (item.slug === 'espresso' ? 'No Sugar' : 'Normal Sugar');

        return (
          <div
            key={item.lineKey}
            className="flex flex-col gap-2 py-2.5 first:pt-0 last:pb-2.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-xs font-extrabold text-espresso-900">
                  {item.name}
                </p>
                <span className="text-[11px] font-bold text-caramel-600">
                  {formatRupiah(item.price * item.quantity)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {tempMode === 'both' ? (
                  <div className="inline-flex rounded-lg bg-white p-0.5 ring-1 ring-cream-200">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateItemOption(item.lineKey, {
                          temperature: 'Iced',
                        })
                      }
                      className={`inline-flex cursor-pointer items-center gap-0.5 rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                        currentTemp === 'Iced'
                          ? 'bg-sky-100 text-sky-900'
                          : 'text-coffee-500 hover:text-espresso-900'
                      }`}
                    >
                      <Snowflake className="h-2.5 w-2.5" />
                      Ice
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateItemOption(item.lineKey, {
                          temperature: 'Hot',
                        })
                      }
                      className={`inline-flex cursor-pointer items-center gap-0.5 rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                        currentTemp === 'Hot'
                          ? 'bg-orange-100 text-orange-900'
                          : 'text-coffee-500 hover:text-espresso-900'
                      }`}
                    >
                      <Flame className="h-2.5 w-2.5" />
                      Hot
                    </button>
                  </div>
                ) : (
                  <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-coffee-700 ring-1 ring-cream-200">
                    {tempMode === 'hot-only' ? 'Hot' : 'Ice'}
                  </span>
                )}

                {item.slug !== 'espresso' && (
                  <select
                    value={currentSugar}
                    onChange={(e) =>
                      onUpdateItemOption(item.lineKey, {
                        sugar: e.target.value,
                      })
                    }
                    aria-label={`Takaran gula ${item.name}`}
                    className="cursor-pointer rounded-lg bg-white px-2 py-0.5 text-[10px] font-bold text-coffee-700 ring-1 ring-cream-200 focus:ring-1 focus:ring-amber-cta focus:outline-none"
                  >
                    {SUGAR_CHOICES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => onChangeQuantity(item.lineKey, -1)}
                aria-label={`Kurangi ${item.name}`}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white text-espresso-900 ring-1 ring-cream-200 hover:bg-cream-100"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-6 text-center text-xs font-extrabold text-espresso-900">
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => onChangeQuantity(item.lineKey, 1)}
                aria-label={`Tambah ${item.name}`}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-espresso-900 text-white hover:bg-coffee-700"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeQuantity(item.lineKey, -item.quantity)}
                aria-label={`Hapus ${item.name}`}
                className="ml-0.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-coffee-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );
      })}

      <div className="flex items-center justify-between pt-2.5 text-xs font-extrabold text-espresso-900">
        <span>Total Tagihan ({totalCups} cup)</span>
        <span className="text-base text-caramel-600">
          {formatRupiah(total)}
        </span>
      </div>
    </div>
  );
}
