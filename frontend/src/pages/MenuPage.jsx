import { Coffee, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import ProductCard from '../components/catalog/ProductCard.jsx';
import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from '../data/fallbackMenu.js';
import { apiRequest } from '../services/api.js';

export default function MenuPage() {
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [products, setProducts] = useState(FALLBACK_PRODUCTS);
  const [activeCategory, setActiveCategory] = useState('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFavorite, setOnlyFavorite] = useState(false);
  const [sortBy, setSortBy] = useState('default');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([
      apiRequest('/menu/categories'),
      apiRequest('/menu/products'),
    ])
      .then(([catRes, prodRes]) => {
        if (!mounted) return;
        if (catRes.data?.length) setCategories(catRes.data);
        if (prodRes.data?.length) setProducts(prodRes.data);
      })
      .catch(() => {
        // Gunakan data cadangan bila offline/backend belum dijalankan
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchCategory =
        activeCategory === 'semua' || p.category_slug === activeCategory;
      const matchFavorite = !onlyFavorite || p.is_favorite;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category_name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      return matchCategory && matchFavorite && matchSearch;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, activeCategory, onlyFavorite, searchQuery, sortBy]);

  function resetFilters() {
    setActiveCategory('semua');
    setSearchQuery('');
    setOnlyFavorite(false);
    setSortBy('default');
  }

  return (
    <div className="space-y-5">
      {/* Header + Search + Controls */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-caramel-600 uppercase">
            Katalog Minuman
          </p>
          <h1 className="font-display text-2xl font-bold text-espresso-900 sm:text-3xl">
            Menu JahisCoffee
          </h1>
          <p className="mt-1 text-xs text-coffee-500">
            Klik kartu menu untuk mengatur es, gula, atau tambah catatan khusus.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          {/* Search Bar */}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-coffee-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kopi, matcha, milkshake..."
              className="w-full rounded-xl bg-white py-2.5 pr-9 pl-10 text-xs font-medium text-espresso-900 shadow-2xs ring-1 ring-cream-200 placeholder:text-coffee-500/70 focus:ring-2 focus:ring-amber-cta focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-coffee-500 hover:text-espresso-900"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Sort & Favorite Toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyFavorite((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold ring-1 transition ${
                onlyFavorite
                  ? 'bg-amber-cta/25 text-espresso-900 ring-amber-cta'
                  : 'bg-white text-coffee-700 ring-cream-200 hover:bg-cream-100'
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  onlyFavorite ? 'fill-amber-cta text-amber-cta' : ''
                }`}
              />
              Favorit
            </button>

            <div className="relative flex items-center">
              <SlidersHorizontal className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-coffee-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Urutkan menu"
                className="cursor-pointer appearance-none rounded-xl bg-white py-2.5 pr-7 pl-8 text-xs font-bold text-coffee-700 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
              >
                <option value="default">Rekomendasi</option>
                <option value="price-asc">Harga Terendah</option>
                <option value="price-desc">Harga Tertinggi</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Category Chips */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveCategory('semua')}
          className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition ${
            activeCategory === 'semua'
              ? 'bg-espresso-900 text-white shadow-xs'
              : 'bg-white text-coffee-700 ring-1 ring-cream-200 hover:bg-cream-100'
          }`}
        >
          Semua ({products.length})
        </button>
        {categories.map((cat) => {
          const count = products.filter((p) => p.category_slug === cat.slug).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.slug)}
              className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition ${
                activeCategory === cat.slug
                  ? 'bg-espresso-900 text-white shadow-xs'
                  : 'bg-white text-coffee-700 ring-1 ring-cream-200 hover:bg-cream-100'
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      {loading && products.length === 0 ? (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-2xl bg-cream-100"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl bg-white px-6 py-14 text-center ring-1 ring-cream-200">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cream-100 text-coffee-500">
            <Coffee className="h-7 w-7" />
          </div>
          <p className="mt-3 text-sm font-extrabold text-espresso-900">
            Menu tidak ditemukan
          </p>
          <p className="mt-1 text-xs text-coffee-500">
            Coba ubah kata kunci atau pilih kategori lain.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 cursor-pointer rounded-xl bg-amber-cta px-4 py-2 text-xs font-extrabold text-espresso-900 hover:bg-amber-hover"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
