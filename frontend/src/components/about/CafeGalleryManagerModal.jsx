import {
  AlertCircle,
  Camera,
  ImagePlus,
  Link2,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, resolveBackendAssetUrl } from '../../services/api.js';
import { compressImageFile } from '../../utils/imageCompressor.js';

export const CAFE_PHOTO_TAGS = [
  'Suasana Kafe',
  'Area Nongkrong',
  'Counter & Barista',
  'Racikan & Menu',
  'Momen Pelanggan',
];

export default function CafeGalleryManagerModal({
  photos = [],
  onPhotosChange,
  onClose,
}) {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [mode, setMode] = useState('upload');
  const [pendingFiles, setPendingFiles] = useState([]);
  const [urlInput, setUrlInput] = useState('');
  const [caption, setCaption] = useState('');
  const [tag, setTag] = useState(CAFE_PHOTO_TAGS[0]);
  const [makeFeatured, setMakeFeatured] = useState(photos.length === 0);
  const [dragging, setDragging] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [busyPhotoId, setBusyPhotoId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape' && !submitting && !busyPhotoId) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, submitting, busyPhotoId]);

  async function handleSelectFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) =>
      f.type.startsWith('image/')
    );
    if (files.length === 0) return;

    setErrorMsg('');
    try {
      const limited = files.slice(0, 8);
      const processed = await Promise.all(
        limited.map(async (file) => {
          const dataUrl = await compressImageFile(file, {
            maxDimension: 1400,
            quality: 0.88,
          });
          const defaultCaption = file.name
            .replace(/\.[^.]+$/, '')
            .replace(/[-_]+/g, ' ')
            .trim();
          return {
            name: file.name,
            dataUrl,
            defaultCaption,
          };
        })
      );
      setPendingFiles(processed);
      if (processed.length === 1 && !caption.trim() && processed[0].defaultCaption) {
        setCaption(processed[0].defaultCaption);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memproses file foto kafe.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleAddPhotos(e) {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'upload' && pendingFiles.length === 0) {
      setErrorMsg('Pilih minimal 1 foto kafe dari perangkat terlebih dahulu.');
      return;
    }

    if (mode === 'url' && !urlInput.trim()) {
      setErrorMsg('Masukkan link URL foto kafe (https://...).');
      return;
    }

    setSubmitting(true);
    try {
      let latestList = photos;

      if (mode === 'upload') {
        for (let idx = 0; idx < pendingFiles.length; idx += 1) {
          const item = pendingFiles[idx];
          const itemCaption =
            pendingFiles.length === 1
              ? caption.trim()
              : caption.trim()
              ? `${caption.trim()} (${idx + 1})`
              : item.defaultCaption;

          const res = await apiRequest('/store/gallery', {
            method: 'POST',
            body: JSON.stringify({
              data_url: item.dataUrl,
              caption: itemCaption,
              tag,
              is_featured: makeFeatured && idx === 0,
            }),
          });
          latestList = res.data || latestList;
        }
      } else {
        const res = await apiRequest('/store/gallery', {
          method: 'POST',
          body: JSON.stringify({
            image_url: urlInput.trim(),
            caption: caption.trim(),
            tag,
            is_featured: makeFeatured,
          }),
        });
        latestList = res.data || latestList;
      }

      if (onPhotosChange) onPhotosChange(latestList);
      setPendingFiles([]);
      setUrlInput('');
      setCaption('');
      setMakeFeatured(false);
      showToast('Foto kafe berhasil ditambahkan ke halaman Tentang Jahis!');
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengunggah foto kafe.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSetFeatured(photo) {
    if (photo.is_featured || photo.is_static) return;
    setBusyPhotoId(photo.id);
    setErrorMsg('');
    try {
      const res = await apiRequest(`/store/gallery/${photo.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_featured: true }),
      });
      if (onPhotosChange && res.data) onPhotosChange(res.data);
      showToast('Foto dijadikan Banner Utama halaman Tentang Jahis!');
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengatur foto utama.');
    } finally {
      setBusyPhotoId(null);
    }
  }

  async function handleDeletePhoto(photo) {
    if (photo.is_static) return;
    setBusyPhotoId(photo.id);
    setErrorMsg('');
    try {
      const res = await apiRequest(`/store/gallery/${photo.id}`, {
        method: 'DELETE',
      });
      if (onPhotosChange && res.data) onPhotosChange(res.data);
      showToast('Foto kafe dihapus dari galeri.');
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menghapus foto kafe.');
    } finally {
      setBusyPhotoId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso-950/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={() => {
        if (!submitting && !busyPhotoId) onClose();
      }}
    >
      <div
        className="animate-slide-up relative flex max-h-[93dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-cream-50 shadow-2xl ring-1 ring-cream-200 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cream-200 bg-white px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-espresso-900 text-amber-cta">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-espresso-900 sm:text-lg">
                Kelola Galeri Foto Kafe (Tentang Jahis)
              </h2>
              <p className="text-[11px] text-coffee-500">
                Upload foto suasana kedai, area duduk, barista, atau momen seru
                agar tampil di halaman Tentang Jahis
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting || Boolean(busyPhotoId)}
            onClick={onClose}
            aria-label="Tutup pengelola foto kafe"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-cream-100 text-espresso-900 transition hover:bg-cream-200 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 ring-1 ring-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form Tambah Foto Kafe */}
          <form
            onSubmit={handleAddPhotos}
            className="space-y-3.5 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-espresso-900">
                Tambah Foto Kafe Baru
              </span>
              <div className="inline-flex rounded-lg bg-cream-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setMode('upload')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-bold transition ${
                    mode === 'upload'
                      ? 'bg-white text-espresso-900 shadow-2xs'
                      : 'text-coffee-500 hover:text-espresso-900'
                  }`}
                >
                  <Upload className="h-3 w-3" />
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setMode('url')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-bold transition ${
                    mode === 'url'
                      ? 'bg-white text-espresso-900 shadow-2xs'
                      : 'text-coffee-500 hover:text-espresso-900'
                  }`}
                >
                  <Link2 className="h-3 w-3" />
                  Link URL
                </button>
              </div>
            </div>

            {mode === 'upload' ? (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleSelectFiles(e.target.files)}
                  className="hidden"
                />
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    handleSelectFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-4 text-center transition ${
                    dragging
                      ? 'border-amber-cta bg-amber-cta/10'
                      : 'border-cream-200 bg-cream-50/70 hover:border-caramel-500 hover:bg-cream-100/60'
                  }`}
                >
                  <ImagePlus className="h-6 w-6 text-caramel-600" />
                  <p className="mt-1 text-xs font-bold text-espresso-900">
                    {pendingFiles.length > 0
                      ? `${pendingFiles.length} foto siap diunggah (klik untuk ganti)`
                      : 'Klik atau tarik foto-foto kafe ke sini (bisa pilih banyak sekaligus)'}
                  </p>
                  <p className="mt-0.5 text-[10px] text-coffee-500">
                    JPG, PNG, atau WebP • Otomatis dikompres &amp; tersimpan di
                    database
                  </p>
                </div>

                {pendingFiles.length > 0 && (
                  <div className="mt-2.5 grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {pendingFiles.map((item, idx) => (
                      <div
                        key={`${item.name}-${idx}`}
                        className="relative aspect-[4/3] overflow-hidden rounded-lg bg-cream-100 ring-1 ring-cream-200"
                      >
                        <img
                          src={item.dataUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://contoh.com/suasana-jahis-coffee.jpg"
                  className="w-full rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs text-espresso-900 ring-1 ring-cream-200 placeholder:text-coffee-500/70 focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none"
                />
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <label className="mb-1 block text-[11px] font-bold text-coffee-700">
                  Keterangan / Caption Foto (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Contoh: Area duduk santai & meja kerja JahisCoffee"
                  className="w-full rounded-xl bg-cream-50 px-3 py-2 text-xs text-espresso-900 ring-1 ring-cream-200 focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="mb-1 block text-[11px] font-bold text-coffee-700">
                  Kategori Sudut
                </label>
                <select
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  className="w-full cursor-pointer rounded-xl bg-cream-50 px-3 py-2 text-xs font-bold text-espresso-900 ring-1 ring-cream-200 focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none"
                >
                  {CAFE_PHOTO_TAGS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-espresso-900">
                <input
                  type="checkbox"
                  checked={makeFeatured}
                  onChange={(e) => setMakeFeatured(e.target.checked)}
                  className="h-4 w-4 accent-espresso-900"
                />
                <span>Jadikan Foto Utama (Banner Tentang Jahis)</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-cta px-4 py-2.5 text-xs font-extrabold text-espresso-900 shadow-xs transition hover:bg-amber-hover disabled:opacity-60"
              >
                <ImagePlus className="h-4 w-4" />
                {submitting ? 'Menyimpan Foto...' : 'Simpan ke Galeri Kafe'}
              </button>
            </div>
          </form>

          {/* Daftar Foto Galeri Aktif */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-espresso-900">
                Foto Kafe Terpasang ({photos.length})
              </h3>
              <span className="text-[10px] text-coffee-500">
                Klik ikon bintang untuk jadikan Banner Utama
              </span>
            </div>

            {photos.length === 0 ? (
              <div className="rounded-2xl bg-white p-6 text-center text-xs text-coffee-500 ring-1 ring-cream-200">
                Belum ada foto kafe kustom yang diunggah. Upload foto pertamamu
                di atas!
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {photos.map((photo) => {
                  const src = resolveBackendAssetUrl(photo.image_url);
                  const isBusy = busyPhotoId === photo.id;
                  return (
                    <div
                      key={photo.id}
                      className={`flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-2xs ring-1 ${
                        photo.is_featured
                          ? 'ring-2 ring-amber-cta'
                          : 'ring-cream-200'
                      }`}
                    >
                      <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-cream-100">
                        <img
                          src={src}
                          alt={photo.caption || 'Foto JahisCoffee'}
                          className="h-full w-full object-cover"
                        />
                        {photo.is_featured && (
                          <span className="absolute top-1 left-1 rounded-md bg-espresso-900/90 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-cta">
                            Utama
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <span className="inline-block rounded-md bg-cream-100 px-1.5 py-0.5 text-[9px] font-bold text-coffee-700">
                          {photo.tag || 'Suasana Kafe'}
                        </span>
                        <p className="mt-0.5 truncate text-xs font-bold text-espresso-900">
                          {photo.caption || 'Suasana JahisCoffee'}
                        </p>
                        {photo.is_static && (
                          <p className="text-[10px] text-coffee-500">
                            Dari folder public/images/cafe
                          </p>
                        )}
                      </div>

                      {!photo.is_static && (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy || photo.is_featured}
                            onClick={() => handleSetFeatured(photo)}
                            title={
                              photo.is_featured
                                ? 'Sudah menjadi Foto Utama'
                                : 'Jadikan Foto Utama'
                            }
                            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl ring-1 transition disabled:opacity-50 ${
                              photo.is_featured
                                ? 'bg-amber-cta/25 text-espresso-900 ring-amber-cta'
                                : 'bg-cream-50 text-coffee-500 ring-cream-200 hover:bg-cream-100 hover:text-espresso-900'
                            }`}
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                photo.is_featured
                                  ? 'fill-amber-cta text-amber-cta'
                                  : ''
                              }`}
                            />
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeletePhoto(photo)}
                            title="Hapus foto dari galeri"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-cream-50 text-coffee-500 ring-1 ring-cream-200 transition hover:bg-red-50 hover:text-red-600 hover:ring-red-200 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
