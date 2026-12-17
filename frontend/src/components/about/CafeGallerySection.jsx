import {
  Camera,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Maximize2,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { resolveBackendAssetUrl } from '../../services/api.js';

const DEFAULT_SHOWCASE_PHOTOS = [
  {
    id: 'showcase-interior',
    image_url: '/images/login-bg.jpeg',
    caption: 'Suasana Ruang & Area Duduk Nyaman JahisCoffee',
    tag: 'Suasana Kafe',
    is_featured: true,
  },
  {
    id: 'showcase-cappuccino',
    image_url: '/images/menu/cappuccino.jpeg',
    caption: 'Cappuccino Hangat Racikan Fresh dari Barista',
    tag: 'Racikan & Menu',
  },
  {
    id: 'showcase-magic',
    image_url: '/images/menu/magic.jpeg',
    caption: 'Signature Magic Coffee Teman Kerja & Belajar',
    tag: 'Racikan & Menu',
  },
  {
    id: 'showcase-blue-ocean',
    image_url: '/images/menu/blue-ocean.jpeg',
    caption: 'Blue Ocean Squash Segar Pelepas Dahaga Siang Hari',
    tag: 'Racikan & Menu',
  },
  {
    id: 'showcase-latte',
    image_url: '/images/menu/coffee-latte.jpeg',
    caption: 'Creamy Coffee Latte dengan Biji Kopi Pilihan',
    tag: 'Racikan & Menu',
  },
];

export default function CafeGallerySection({
  photos = [],
  loading = false,
  isStaff = false,
  onOpenManager,
}) {
  const [selectedTag, setSelectedTag] = useState('Semua');
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const hasCustomPhotos = photos.length > 0;
  const activeGallery = hasCustomPhotos ? photos : DEFAULT_SHOWCASE_PHOTOS;

  const availableTags = useMemo(() => {
    const unique = new Set();
    for (const item of activeGallery) {
      if (item.tag) unique.add(item.tag);
    }
    return unique.size > 1 ? ['Semua', ...Array.from(unique)] : [];
  }, [activeGallery]);

  const filteredPhotos = useMemo(() => {
    if (selectedTag === 'Semua') return activeGallery;
    return activeGallery.filter((item) => item.tag === selectedTag);
  }, [activeGallery, selectedTag]);

  useEffect(() => {
    if (
      selectedTag !== 'Semua' &&
      !activeGallery.some((p) => p.tag === selectedTag)
    ) {
      setSelectedTag('Semua');
    }
  }, [activeGallery, selectedTag]);

  useEffect(() => {
    if (lightboxIndex === null) return undefined;
    function handleKey(e) {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredPhotos.length
        );
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredPhotos.length) % filteredPhotos.length
        );
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, filteredPhotos.length]);

  const activeLightboxPhoto =
    lightboxIndex !== null ? filteredPhotos[lightboxIndex] || null : null;

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-caramel-600 uppercase">
            <Camera className="h-3.5 w-3.5" />
            Galeri &amp; Suasana Kedai
          </p>
          <h2 className="mt-0.5 font-display text-xl font-bold text-espresso-900 sm:text-2xl">
            Intip Sudut Nyaman &amp; Momen di JahisCoffee
          </h2>
          <p className="mt-1 text-xs text-coffee-500">
            Tempat singgah yang hangat buat ngopi pagi, nugas bareng teman,
            sampai lembur masa ujian.
          </p>
        </div>

        {isStaff && onOpenManager && (
          <button
            type="button"
            onClick={onOpenManager}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-cta px-4 py-2.5 text-xs font-extrabold text-espresso-900 shadow-xs transition hover:bg-amber-hover active:scale-[0.99]"
          >
            <ImagePlus className="h-4 w-4" />
            {hasCustomPhotos
              ? 'Tambah / Kelola Foto Kafe'
              : '+ Upload Foto Kafe Asli'}
          </button>
        )}
      </div>

      {/* Info Box Kecil Khusus Kasir/Admin Jika Belum Upload Foto Kafe Sendiri */}
      {isStaff && !hasCustomPhotos && !loading && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-cta/15 px-4 py-3 text-xs text-espresso-900 ring-1 ring-amber-cta">
          <span className="inline-flex items-center gap-2 font-semibold">
            <Sparkles className="h-4 w-4 shrink-0 text-caramel-600" />
            Saat ini menampilkan galeri contoh bawaan. Klik tombol{' '}
            <strong>+ Upload Foto Kafe Asli</strong> untuk memasang foto-foto
            kedai JahisCoffee!
          </span>
        </div>
      )}

      {/* Filter Tag Pills */}
      {availableTags.length > 1 && (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {availableTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                selectedTag === tag
                  ? 'bg-espresso-900 text-white shadow-2xs'
                  : 'bg-white text-coffee-700 ring-1 ring-cream-200 hover:bg-cream-100'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {/* Bento Mosaic Photo Grid */}
      {loading && photos.length === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="h-64 animate-pulse rounded-3xl bg-cream-100 sm:col-span-2 sm:row-span-2 sm:h-full" />
          <div className="h-44 animate-pulse rounded-2xl bg-cream-100" />
          <div className="h-44 animate-pulse rounded-2xl bg-cream-100" />
          <div className="h-44 animate-pulse rounded-2xl bg-cream-100" />
          <div className="h-44 animate-pulse rounded-2xl bg-cream-100" />
        </div>
      ) : (
        <div className="grid auto-rows-[190px] grid-cols-1 gap-3.5 sm:auto-rows-[200px] sm:grid-cols-2 lg:grid-cols-4">
          {filteredPhotos.map((photo, idx) => {
            const isHeroTile = idx === 0 && filteredPhotos.length >= 3;
            const resolvedSrc = resolveBackendAssetUrl(photo.image_url);

            return (
              <button
                key={photo.id || idx}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className={`group relative cursor-pointer overflow-hidden rounded-2xl bg-espresso-950 text-left shadow-xs ring-1 ring-cream-200 transition duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
                  isHeroTile ? 'sm:col-span-2 sm:row-span-2 sm:rounded-3xl' : ''
                }`}
              >
                <img
                  src={resolvedSrc}
                  alt={photo.caption || 'Galeri JahisCoffee'}
                  loading={idx < 3 ? 'eager' : 'lazy'}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />

                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-espresso-950/85 via-espresso-950/20 to-transparent opacity-90 transition group-hover:opacity-100" />

                {/* Top Badges */}
                <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
                  {photo.tag ? (
                    <span className="rounded-full bg-espresso-950/70 px-2.5 py-1 text-[10px] font-bold text-amber-cta backdrop-blur-xs">
                      {photo.tag}
                    </span>
                  ) : (
                    <span />
                  )}

                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white opacity-0 backdrop-blur-xs transition group-hover:opacity-100">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </span>
                </div>

                {/* Bottom Caption */}
                <div className="absolute right-3.5 bottom-3.5 left-3.5">
                  <p
                    className={`line-clamp-2 font-bold text-white drop-shadow-xs ${
                      isHeroTile ? 'text-sm sm:text-base' : 'text-xs'
                    }`}
                  >
                    {photo.caption || 'Suasana Hangat di JahisCoffee'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox Fullscreen Viewer */}
      {activeLightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Tutup tampilan foto"
            className="absolute top-4 right-4 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30"
          >
            <X className="h-5 w-5" />
          </button>

          {filteredPhotos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(
                    (prev) =>
                      (prev - 1 + filteredPhotos.length) %
                      filteredPhotos.length
                  );
                }}
                aria-label="Foto sebelumnya"
                className="absolute left-3 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30 sm:left-6"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(
                    (prev) => (prev + 1) % filteredPhotos.length
                  );
                }}
                aria-label="Foto berikutnya"
                className="absolute right-3 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30 sm:right-6"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl space-y-3 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={resolveBackendAssetUrl(activeLightboxPhoto.image_url)}
              alt={activeLightboxPhoto.caption || 'Foto JahisCoffee'}
              className="mx-auto max-h-[78dvh] w-auto rounded-2xl object-contain shadow-2xl ring-1 ring-white/15"
            />
            <div className="space-y-1">
              {activeLightboxPhoto.tag && (
                <span className="inline-block rounded-full bg-amber-cta/20 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-cta">
                  {activeLightboxPhoto.tag}
                </span>
              )}
              <p className="text-sm font-bold text-white">
                {activeLightboxPhoto.caption || 'Suasana JahisCoffee'}
              </p>
              <p className="text-[11px] text-cream-200/75">
                Foto {lightboxIndex + 1} dari {filteredPhotos.length}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
