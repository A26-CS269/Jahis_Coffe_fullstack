import { Coffee, Plus, Search, X } from 'lucide-react';
import { STOCK_FILTERS } from '../cashierConstants.js';
import CashierMenuCard from './CashierMenuCard.jsx';

export default function CashierMenuTab({
  products,
  categories,
  filteredProducts,
  stockCounts,
  stockSearch,
  setStockSearch,
  stockFilter,
  setStockFilter,
  stockCategoryFilter,
  setStockCategoryFilter,
  updatingProductId,
  togglingFavoriteId,
  onToggleAvailability,
  onToggleFavorite,
  onOpenCreateModal,
  onOpenEditModal,
  onRequestDelete,
}) {
  return (
    <div className="space-y-4">
      {/* Top Banner & Primary Add Menu CTA */}
      <div className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h2 className="font-display text-lg font-bold text-espresso-900">
            Katalog &amp; Stok Menu Minuman
          </h2>
          <p className="mt-0.5 text-xs text-coffee-500">
            Kelola daftar minuman, harga, foto, label favorit, serta status
            ketersediaan stok harian secara real-time.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-cta px-4 py-2.5 text-xs font-extrabold text-espresso-900 shadow-xs transition hover:bg-amber-hover active:scale-[0.98]"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Tambah Menu Baru
        </button>
      </div>

      {/* Search, Status Filter & Category Filter */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {STOCK_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setStockFilter(f.key)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  stockFilter === f.key
                    ? 'bg-espresso-900 text-white shadow-2xs'
                    : 'bg-white text-coffee-700 ring-1 ring-cream-200 hover:bg-cream-100'
                }`}
              >
                {f.label} ({stockCounts[f.key]})
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-coffee-500" />
            <input
              type="text"
              value={stockSearch}
              onChange={(e) => setStockSearch(e.target.value)}
              placeholder="Cari nama menu, kategori, deskripsi..."
              className="w-full rounded-xl bg-white py-2.5 pr-9 pl-10 text-xs font-medium text-espresso-900 shadow-2xs ring-1 ring-cream-200 placeholder:text-coffee-500/70 focus:ring-2 focus:ring-amber-cta focus:outline-none"
            />
            {stockSearch && (
              <button
                type="button"
                onClick={() => setStockSearch('')}
                aria-label="Hapus pencarian stok"
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-coffee-500 hover:text-espresso-900"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        {categories.length > 0 && (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setStockCategoryFilter('all')}
              className={`shrink-0 cursor-pointer rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                stockCategoryFilter === 'all'
                  ? 'bg-amber-cta/25 text-espresso-900 ring-1 ring-amber-cta'
                  : 'bg-white text-coffee-600 ring-1 ring-cream-200 hover:bg-cream-100'
              }`}
            >
              Semua Kategori
            </button>
            {categories.map((cat) => {
              const count = products.filter(
                (p) => p.category_slug === cat.slug || p.category_id === cat.id
              ).length;
              const active = stockCategoryFilter === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setStockCategoryFilter(cat.slug)}
                  className={`shrink-0 cursor-pointer rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                    active
                      ? 'bg-amber-cta/25 text-espresso-900 ring-1 ring-amber-cta'
                      : 'bg-white text-coffee-600 ring-1 ring-cream-200 hover:bg-cream-100'
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-12 text-center ring-1 ring-cream-200">
          <Coffee className="h-8 w-8 text-coffee-500/60" />
          <p className="mt-2.5 text-sm font-extrabold text-espresso-900">
            Menu tidak ditemukan
          </p>
          <p className="mt-1 text-xs text-coffee-500">
            Ubah filter kategori/pencarian, atau tambahkan menu baru sekarang.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {(stockSearch ||
              stockFilter !== 'all' ||
              stockCategoryFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setStockSearch('');
                  setStockFilter('all');
                  setStockCategoryFilter('all');
                }}
                className="cursor-pointer rounded-xl bg-cream-100 px-3.5 py-2 text-xs font-bold text-espresso-900 hover:bg-cream-200"
              >
                Reset Filter
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-cta px-3.5 py-2 text-xs font-extrabold text-espresso-900 hover:bg-amber-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Menu Baru
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <CashierMenuCard
              key={product.id}
              product={product}
              togglingStock={updatingProductId === product.id}
              togglingFavorite={togglingFavoriteId === product.id}
              onToggleAvailability={onToggleAvailability}
              onToggleFavorite={onToggleFavorite}
              onEdit={onOpenEditModal}
              onDelete={onRequestDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
