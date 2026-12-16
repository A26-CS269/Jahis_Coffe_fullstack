import {
  ArrowRight,
  Clock,
  Coffee,
  Info,
  QrCode,
  Sparkles,
  Store,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/catalog/ProductCard.jsx';
import AiBaristaSection from '../components/home/AiBaristaSection.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useStoreStatus } from '../context/StoreStatusContext.jsx';
import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from '../data/fallbackMenu.js';
import { apiRequest } from '../services/api.js';
import { getHeroImageUrl } from '../utils/menuImages.js';

const STEPS = [
  {
    icon: Coffee,
    title: '1. Login & Pilih Menu',
    desc: 'Masuk akun agar pesanan aman, lalu atur Ice/Hot & takaran gula.',
  },
  {
    icon: QrCode,
    title: '2. Bayar QRIS Otomatis',
    desc: 'Pesan mandiri bayar pakai QRIS. Mau bayar Cash? Langsung di kasir.',
  },
  {
    icon: Clock,
    title: '3. Pantau & Ambil Mandiri',
    desc: 'Cek status kopi di HP — kalau sudah jadi, tinggal ambil di bar.',
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const { storeStatus } = useStoreStatus();
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [products, setProducts] = useState(FALLBACK_PRODUCTS);
  const [activeCategory, setActiveCategory] = useState('semua');
  const heroImageUrl = getHeroImageUrl();

  useEffect(() => {
    let mounted = true;
    Promise.all([
      apiRequest('/menu/categories'),
      apiRequest('/menu/products?favorite=true'),
    ])
      .then(([catRes, prodRes]) => {
        if (!mounted) return;
        if (catRes.data?.length) setCategories(catRes.data);
        if (prodRes.data?.length) setProducts(prodRes.data);
      })
      .catch(() => {
        // Gunakan data cadangan bila backend belum aktif
      });
    return () => {
      mounted = false;
    };
  }, []);

  const favoriteProducts = useMemo(() => {
    const favs = products.filter((p) => p.is_favorite);
    if (activeCategory === 'semua') return favs;
    return favs.filter((p) => p.category_slug === activeCategory);
  }, [products, activeCategory]);

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Hero Banner (Responsive Asymmetric Grid on Desktop) */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-espresso-950 via-espresso-900 to-caramel-600 text-white shadow-xl">
        <div className="grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:gap-8 lg:p-10">
          <div className="relative z-10 space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wider uppercase backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-amber-cta" />
                TERANGI JALANMU
              </span>
              {storeStatus && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 backdrop-blur-xs ${
                    storeStatus.effective_status === 'open'
                      ? 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/35'
                      : storeStatus.effective_status === 'prayer_break'
                      ? 'bg-amber-400/25 text-amber-200 ring-amber-300/40'
                      : 'bg-rose-500/25 text-rose-200 ring-rose-300/40'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      storeStatus.effective_status === 'open'
                        ? 'bg-emerald-400'
                        : storeStatus.effective_status === 'prayer_break'
                        ? 'bg-amber-400'
                        : 'bg-rose-400'
                    }`}
                  />
                  {storeStatus.effective_status === 'open'
                    ? storeStatus.is_extended_hours
                      ? 'Sedang Buka (Jam Fleksibel)'
                      : 'Sedang Buka • 07.00–17.00 WIB'
                    : storeStatus.effective_status === 'prayer_break'
                    ? 'Istirahat Sholat Sebentar'
                    : 'Sedang Tutup (Tetap Bisa Pesan)'}
                </span>
              )}
              <span className="text-xs font-medium text-cream-200">
                Halo, Selamat Datang {user ? user.name.split(' ')[0] : 'Penikmat Kopi'} 👋
              </span>
            </div>

            <h1 className="font-display text-2xl leading-tight font-bold tracking-tight sm:text-4xl lg:text-[42px]">
              Terangi Harimu dengan{' '}
              <span className="text-amber-cta">Kopi &amp; Matcha</span> Terbaik
            </h1>

            <p className="max-w-xl text-xs leading-relaxed text-cream-100/90 sm:text-sm">
              Setiap tegukan, langkah kebaikan. Bersama menebar manfaat,
              menerangi jalan sesama. Pesan mandiri pakai QRIS otomatis atau
              bayar cash langsung di kasir — pantau status dan ambil di bar.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-cta px-5 py-3 text-xs font-extrabold text-espresso-900 shadow-md transition hover:bg-amber-hover active:scale-95 sm:text-sm"
              >
                Pesan Sekarang
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/tentang"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-xs font-bold text-white ring-1 ring-white/20 backdrop-blur-xs transition hover:bg-white/20 sm:text-sm"
              >
                <Info className="h-4 w-4 text-amber-cta" />
                Tentang Jahis
              </Link>
            </div>
          </div>

          <div className="relative hidden lg:col-span-5 lg:block">
            <div className="overflow-hidden rounded-2xl bg-espresso-950/30 ring-1 ring-white/15 shadow-2xl">
              <img
                src={heroImageUrl}
                alt="Seduhan Kopi & Matcha JahisCoffee"
                className="h-64 w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Ordering Workflow Strip */}
      <section className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {STEPS.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="flex items-start gap-3.5 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200/80"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream-100 text-caramel-600">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xs font-extrabold text-espresso-900 sm:text-sm">
                {title}
              </h2>
              <p className="mt-0.5 text-[11px] leading-relaxed text-coffee-500">
                {desc}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Sobat Kopi AI Barista & Prediksi Tren Menu */}
      <AiBaristaSection />

      {/* Mengenal JahisCoffee (untuk Orang Awam) */}
      <section className="rounded-3xl bg-white p-5 shadow-xs ring-1 ring-cream-200 sm:p-7">
        <div className="grid items-center gap-5 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-8">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-caramel-600 uppercase">
              <Store className="h-3.5 w-3.5" />
              Baru Kenal JahisCoffee?
            </p>
            <h2 className="font-display text-xl font-bold text-espresso-900 sm:text-2xl">
              Apa Itu JahisCoffee?
            </h2>
            <p className="text-xs leading-relaxed text-coffee-700 sm:text-sm">
              <strong>JahisCoffee</strong> adalah kedai kopi &amp; matcha dengan
              semangat <strong>&ldquo;Terangi Jalanmu&rdquo;</strong> — menyajikan
              41 pilihan kopi arabika, matcha Jepang, milkshake, dan squash segar
              mulai <strong>Rp 9.000</strong>. Tanpa sistem meja ribet: pesan
              mandiri via QRIS (atau cash langsung di kasir), pantau status di HP,
              lalu ambil sendiri saat kopimu sudah jadi.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 lg:col-span-4 lg:justify-end">
            <Link
              to="/tentang"
              className="inline-flex items-center gap-2 rounded-xl bg-espresso-900 px-4 py-3 text-xs font-extrabold text-white shadow-xs transition hover:bg-coffee-700"
            >
              Kenali JahisCoffee
              <ArrowRight className="h-4 w-4 text-amber-cta" />
            </Link>
            <Link
              to="/pesanan"
              className="inline-flex items-center gap-2 rounded-xl bg-cream-100 px-4 py-3 text-xs font-bold text-espresso-900 transition hover:bg-cream-200"
            >
              Cek Status Pesanan
            </Link>
          </div>
        </div>
      </section>

      {/* Kategori & Produk Favorit */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-caramel-600 uppercase">
              Pilihan Barista
            </p>
            <h2 className="font-display text-xl font-bold text-espresso-900 sm:text-2xl">
              Menu Favorit Pelanggan
            </h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-caramel-600 hover:text-espresso-900 hover:underline sm:text-sm"
          >
            Lihat Semua Menu
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Category Filter Pills */}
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
            Semua Favorit
          </button>
          {categories.map((cat) => (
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
              {cat.name}
            </button>
          ))}
        </div>

        {favoriteProducts.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center text-xs text-coffee-500 ring-1 ring-cream-200">
            <p>Belum ada produk favorit di kategori ini.</p>
            <Link
              to="/menu"
              className="mt-3 inline-flex items-center gap-1 font-bold text-caramel-600 hover:underline"
            >
              Jelajahi seluruh menu
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {favoriteProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
