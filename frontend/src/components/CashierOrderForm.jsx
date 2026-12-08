import { Minus, Plus, Search } from 'lucide-react';
import { formatRupiah } from '../services/api.js';

export default function CashierOrderForm({
  customerName,
  setCustomerName,
  productSearch,
  setProductSearch,
  productMatches,
  items,
  notes,
  setNotes,
  creating,
  onAddItem,
  onChangeQuantity,
  onSubmit,
}) {
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-extrabold text-espresso-900">
            Input Pesanan Tunai
          </h2>
          <p className="mt-0.5 text-xs text-coffee-500">
            Pesanan kasir langsung masuk antrean barista.
          </p>
        </div>
        <span className="rounded-full bg-cream-100 px-2.5 py-1 text-[11px] font-bold text-espresso-900">
          Ambil mandiri
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-bold text-coffee-700">
          Nama pelanggan
          <input
            required
            value={customerName}
            onChange={(event) => setCustomerName(event.target.value)}
            maxLength={120}
            placeholder="Nama untuk dipanggil"
            className="w-full rounded-xl bg-cream-50 px-3 py-2.5 text-xs font-medium text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
          />
        </label>

        <label className="space-y-1 text-xs font-bold text-coffee-700">
          Cari menu
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-coffee-500" />
            <input
              type="text"
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && productMatches.length > 0) {
                  event.preventDefault();
                  onAddItem(productMatches[0].id);
                }
              }}
              placeholder="Ketik nama menu, contoh: aren latte"
              className="w-full rounded-xl bg-cream-50 py-2.5 pr-3 pl-9 text-xs font-medium text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
            />

            {productSearch.trim() && (
              <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-cream-200 bg-white p-1.5 shadow-lg">
                {productMatches.length === 0 ? (
                  <p className="px-3 py-2 text-[11px] text-coffee-500">
                    Menu tidak ditemukan atau sedang habis.
                  </p>
                ) : (
                  productMatches.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => onAddItem(product.id)}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-cream-100"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-bold text-espresso-900">
                          {product.name}
                        </span>
                        <span className="block text-[10px] text-coffee-500">
                          {product.category_name}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-extrabold text-caramel-600">
                        {formatRupiah(product.price)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </label>
      </div>

      {items.length > 0 && (
        <div className="divide-y divide-cream-100 rounded-xl bg-cream-50 px-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-espresso-900">
                  {item.name}
                </p>
                <p className="text-[11px] text-coffee-500">
                  {formatRupiah(item.price * item.quantity)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeQuantity(item.id, -1)}
                  aria-label={`Kurangi ${item.name}`}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white text-espresso-900 ring-1 ring-cream-200"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-5 text-center text-xs font-bold text-espresso-900">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeQuantity(item.id, 1)}
                  aria-label={`Tambah ${item.name}`}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white text-espresso-900 ring-1 ring-cream-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          <div className="flex justify-between py-2.5 text-xs font-extrabold text-espresso-900">
            <span>Total tunai</span>
            <span>{formatRupiah(total)}</span>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={500}
          placeholder="Catatan minuman, contoh: less sugar atau oat milk"
          className="min-w-0 flex-1 rounded-xl bg-cream-50 px-3 py-2.5 text-xs font-medium text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
        />
        <button
          type="submit"
          disabled={creating || items.length === 0}
          className="cursor-pointer rounded-xl bg-amber-cta px-4 py-2.5 text-xs font-extrabold text-espresso-900 hover:bg-amber-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {creating ? 'Menyimpan...' : 'Simpan Pesanan Tunai'}
        </button>
      </div>
    </form>
  );
}
