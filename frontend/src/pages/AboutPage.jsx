import {
  ArrowRight,
  Camera,
  Clock,
  Coffee,
  HeartHandshake,
  Instagram,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CafeGalleryManagerModal from '../components/about/CafeGalleryManagerModal.jsx';
import CafeGallerySection from '../components/about/CafeGallerySection.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest, resolveBackendAssetUrl } from '../services/api.js';
import {
  getHeroImageUrl,
  getLoginBackgroundUrl,
  getStaticCafePhotos,
} from '../utils/menuImages.js';

const HIGHLIGHTS = [
  {
    icon: Coffee,
    title: 'Kopi Arabika & Matcha Pilihan',
    desc: 'Dari Espresso klasik, Kopi Susu Gula Aren, hingga Ceremonial Matcha, Milkshake, dan Squash segar — diracik fresh setiap pesanan masuk.',
  },
  {
    icon: Wallet,
    title: 'Harga Ramah di Kantong',
    desc: 'Mulai Rp 9.000 sampai Rp 20.000 saja, kamu sudah bisa menikmati minuman racikan kafe berkualitas setiap hari.',
  },
  {
    icon: QrCode,
    title: 'Pesan Praktis & Anti-Ribet',
    desc: 'Pesan sendiri dari HP cukup login lalu bayar QRIS otomatis. Mau bayar tunai/cash? Langsung pesan lewat kasir kami.',
  },
  {
    icon: Store,
    title: 'Ambil Mandiri di Counter',
    desc: 'Tanpa perlu nomor meja. Cukup pantau layar HP — begitu status tertulis "Sudah Jadi!", tinggal ambil kopimu di bar.',
  },
];

const MENU_SERIES = [
  { name: 'Black & White', desc: 'Espresso, Americano, Long Black, Cappuccino, Latte & Magic' },
  { name: 'Milk Based Coffee', desc: 'Aren Latte, Creamy Aren, Butterscotch, Sea Salt, Pandan & lainnya' },
  { name: 'Matcha Series', desc: 'Matcha Latte, Dirty Matcha, Matcha Strawberry & Matcha Oat' },
  { name: 'Milk Shake & Squash', desc: 'Chocolate, Taro, Red Velvet, Oreo Cream, Blue Ocean, Markisa' },
];

export default function AboutPage() {
  const { isStaff } = useAuth();
  const staticCafePhotos = useMemo(() => getStaticCafePhotos(), []);
  const [uploadedPhotos, setUploadedPhotos] = useState([]);
  const [loadingGallery, setLoadingGallery] = useState(true);
  const [showGalleryModal, setShowGalleryModal] = useState(false);

  const loadGallery = useCallback(async () => {
    setLoadingGallery(true);
    try {
      const res = await apiRequest('/store/gallery');
      if (Array.isArray(res.data)) {
        setUploadedPhotos(res.data);
      }
    } catch {
      // Gunakan fallback bila server belum merespons
    } finally {
      setLoadingGallery(false);
    }
  }, []);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const combinedGallery = useMemo(
    () => [...uploadedPhotos, ...staticCafePhotos],
    [uploadedPhotos, staticCafePhotos]
  );

  const heroImageUrl = useMemo(() => {
    const webFeatured = uploadedPhotos.find((p) => p.is_featured);
    if (webFeatured?.image_url) {
      return resolveBackendAssetUrl(webFeatured.image_url);
    }
    const baseHero = getHeroImageUrl();
    if (baseHero && !baseHero.endsWith('.svg')) {
      return baseHero;
    }
    if (combinedGallery[0]?.image_url) {
      return resolveBackendAssetUrl(combinedGallery[0].image_url);
    }
    return getLoginBackgroundUrl() || baseHero;
  }, [uploadedPhotos, combinedGallery]);

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Intro Hero */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-espresso-950 via-espresso-900 to-caramel-600 text-white shadow-xl">
        <div className="grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:gap-8 lg:p-10">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wider uppercase backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-amber-cta" />
                Mengenal JahisCoffee
              </span>

              {isStaff && (
                <button
                  type="button"
                  onClick={() => setShowGalleryModal(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-amber-cta px-3 py-1 text-[11px] font-extrabold text-espresso-900 shadow-xs transition hover:bg-amber-hover"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Kelola Foto Kafe
                </button>
              )}
            </div>

            <h1 className="font-display text-2xl leading-tight font-bold sm:text-4xl">
              Apa Itu <span className="text-amber-cta">JahisCoffee</span>?
            </h1>

            <p className="text-xs leading-relaxed text-cream-100/90 sm:text-sm">
              <strong>JahisCoffee</strong> (<code>@jahiscoffeeshop</code>) adalah
              kedai kopi dan minuman kekinian yang hadir dengan semangat{' '}
              <strong>&ldquo;Terangi Jalanmu&rdquo;</strong>. Kami percaya setiap
              cangkir kopi bukan sekadar pelepas dahaga, melainkan teman baik yang
              memberi energi positif untuk menemani aktivitas, kerja, belajar, dan
              momen santai kamu setiap hari.
            </p>

            <div className="rounded-2xl bg-white/10 p-4 text-xs leading-relaxed text-cream-100 ring-1 ring-white/15">
              <p className="font-extrabold text-amber-cta">
                Filosofi &ldquo;Terangi Jalanmu&rdquo;
              </p>
              <p className="mt-1">
                &ldquo;Setiap tegukan, langkah kebaikan. Bersama menebar manfaat,
                menerangi jalan sesama.&rdquo; — Semangat ini menjadi pengingat
                bahwa hal sederhana seperti secangkir kopi yang jujur dan hangat
                bisa mengawali hari yang lebih baik.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl bg-espresso-950/30 shadow-2xl ring-1 ring-white/15">
              <img
                src={heroImageUrl}
                alt="Tentang JahisCoffee"
                className="h-60 w-full object-cover sm:h-72"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Galeri Foto & Suasana Kafe */}
      <CafeGallerySection
        photos={combinedGallery}
        loading={loadingGallery}
        isStaff={isStaff}
        onOpenManager={() => setShowGalleryModal(true)}
      />

      {/* Why JahisCoffee */}
      <section className="space-y-4">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-caramel-600 uppercase">
            Kenapa JahisCoffee?
          </p>
          <h2 className="font-display text-xl font-bold text-espresso-900 sm:text-2xl">
            Ringkasnya Tentang Kami untuk Pengunjung Baru
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="flex items-start gap-3.5 rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cream-100 text-caramel-600">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-espresso-900">
                  {title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-coffee-700">
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Cara Pesan Dua Jalur */}
      <section className="grid gap-4 rounded-3xl bg-white p-6 shadow-xs ring-1 ring-cream-200 md:grid-cols-2 md:p-8">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-cta/20 px-3 py-1 text-[11px] font-extrabold text-espresso-900">
            <ShieldCheck className="h-3.5 w-3.5 text-caramel-600" />
            Jalur 1 • Pesan Mandiri dari HP
          </div>
          <h3 className="font-display text-lg font-bold text-espresso-900">
            Login &rarr; Pilih Menu &rarr; QRIS Otomatis
          </h3>
          <ol className="list-inside list-decimal space-y-1.5 text-xs leading-relaxed text-coffee-700">
            <li>
              <strong>Masuk / Daftar akun</strong> dulu supaya pesanan aman &amp;
              terdata resmi.
            </li>
            <li>
              Pilih minuman favorit di menu (atur Ice/Hot dan takaran gula).
            </li>
            <li>
              Bayar dengan scan <strong>QRIS otomatis</strong> memakai mobile
              banking atau e-wallet yang mendukung QRIS.
            </li>
            <li>
              Pantau halaman <strong>Pesanan</strong> — kalau sudah muncul tulisan{' '}
              <strong className="text-emerald-700">Sudah Jadi!</strong>, langsung
              ambil di counter bar.
            </li>
          </ol>
        </div>

        <div className="space-y-3 border-t border-cream-200 pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-cream-100 px-3 py-1 text-[11px] font-extrabold text-espresso-900">
            <HeartHandshake className="h-3.5 w-3.5 text-caramel-600" />
            Jalur 2 • Pesan Langsung di Kasir
          </div>
          <h3 className="font-display text-lg font-bold text-espresso-900">
            Mau Bayar Cash / Tunai? Ke Kasir Saja
          </h3>
          <ol className="list-inside list-decimal space-y-1.5 text-xs leading-relaxed text-coffee-700">
            <li>
              Datang langsung ke meja kasir JahisCoffee dan sebutkan pesananmu.
            </li>
            <li>
              Kasir akan memasukkan pesanan kamu langsung ke sistem antrean.
            </li>
            <li>
              Pembayaran di kasir mendukung <strong>Cash (Tunai)</strong> maupun
              QRIS.
            </li>
            <li>
              Setelah pesanan selesai dibuat barista, ambil langsung di counter bar.
            </li>
          </ol>
        </div>
      </section>

      {/* Pilihan Seri Minuman */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-caramel-600 uppercase">
              41 Varian Menu
            </p>
            <h2 className="font-display text-xl font-bold text-espresso-900 sm:text-2xl">
              Ada Minuman Apa Saja di JahisCoffee?
            </h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-caramel-600 hover:text-espresso-900 hover:underline sm:text-sm"
          >
            Buka Daftar Menu
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MENU_SERIES.map((series) => (
            <div
              key={series.name}
              className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200"
            >
              <p className="text-sm font-extrabold text-espresso-900">
                {series.name}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-coffee-500">
                {series.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Info Operasional & CTA */}
      <section className="flex flex-col justify-between gap-4 rounded-3xl bg-espresso-900 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-4 text-xs text-cream-200">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Clock className="h-4 w-4 text-amber-cta" />
              Jam Formal: 07.00 – 17.00 WIB (Fleksibel / Buka Malam Masa Ujian)
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Instagram className="h-4 w-4 text-amber-cta" />
              @jahiscoffeeshop
            </span>
          </div>
          <h2 className="font-display text-xl font-bold">
            Siap Menikmati Seduhan JahisCoffee Hari Ini?
          </h2>
          <p className="text-xs text-cream-200">
            Lihat daftar menu lengkap kami atau masuk dengan akunmu untuk langsung pesan.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-cta px-5 py-3 text-xs font-extrabold text-espresso-900 shadow transition hover:bg-amber-hover"
          >
            Lihat Menu
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/masuk"
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-xs font-bold text-white ring-1 ring-white/20 transition hover:bg-white/20"
          >
            Masuk / Daftar
          </Link>
        </div>
      </section>
      {showGalleryModal && (
        <CafeGalleryManagerModal
          photos={combinedGallery}
          onPhotosChange={(nextUploaded) => setUploadedPhotos(nextUploaded)}
          onClose={() => setShowGalleryModal(false)}
        />
      )}
    </div>
  );
}
