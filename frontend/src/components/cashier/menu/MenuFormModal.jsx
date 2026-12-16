import {
  AlertCircle,
  CheckCircle2,
  PencilLine,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  apiRequest,
  formatRupiah,
  resolveBackendAssetUrl,
} from '../../../services/api.js';
import {
  compressImageFile,
  formatThousandDigits,
} from '../../../utils/imageCompressor.js';
import { getProductImageUrl } from '../../../utils/menuImages.js';
import MenuPhotoUploader from './MenuPhotoUploader.jsx';

const QUICK_PRICES = [10000, 13000, 15000, 16000, 18000, 20000];

export function slugifyMenuName(text) {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export default function MenuFormModal({
  categories = [],
  existingProducts = [],
  initialProduct = null,
  onClose,
  onSaved,
}) {
  const isEdit = Boolean(initialProduct?.id);

  const [name, setName] = useState(initialProduct?.name || '');
  const [slug, setSlug] = useState(initialProduct?.slug || '');
  const [manualSlug, setManualSlug] = useState(isEdit);
  const [showSlugEditor, setShowSlugEditor] = useState(false);
  const [categoryId, setCategoryId] = useState(
    initialProduct?.category_id || categories[0]?.id || ''
  );
  const [priceDigits, setPriceDigits] = useState(
    initialProduct?.price !== undefined ? String(initialProduct.price) : ''
  );
  const [description, setDescription] = useState(
    initialProduct?.description || ''
  );
  const [isAvailable, setIsAvailable] = useState(
    initialProduct ? Boolean(initialProduct.is_available) : true
  );
  const [isFavorite, setIsFavorite] = useState(
    initialProduct ? Boolean(initialProduct.is_favorite) : false
  );

  const initialExternalUrl =
    initialProduct?.image_url &&
    (initialProduct.image_url.startsWith('http://') ||
      initialProduct.image_url.startsWith('https://'))
      ? initialProduct.image_url
      : '';

  const [imageMode, setImageMode] = useState(
    initialExternalUrl ? 'url' : 'upload'
  );
  const [imageUrlInput, setImageUrlInput] = useState(initialExternalUrl);
  const [uploadedPath, setUploadedPath] = useState(
    initialProduct?.image_url || ''
  );
  const [rawSourceDataUrl, setRawSourceDataUrl] = useState('');
  const [pendingDataUrl, setPendingDataUrl] = useState('');
  const [pendingFileName, setPendingFileName] = useState('');
  const [imageRemoved, setImageRemoved] = useState(false);
  const [isAdjustingPhoto, setIsAdjustingPhoto] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!categoryId && categories.length > 0) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !submitting) onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  function handleNameChange(nextName) {
    setName(nextName);
    if (!manualSlug) {
      const baseSlug = slugifyMenuName(nextName);
      if (!baseSlug) {
        setSlug('');
        return;
      }
      const taken = new Set(
        existingProducts
          .filter((p) => !isEdit || p.id !== initialProduct.id)
          .map((p) => p.slug)
      );
      if (!taken.has(baseSlug)) {
        setSlug(baseSlug);
      } else {
        let counter = 2;
        while (taken.has(`${baseSlug}-${counter}`)) counter += 1;
        setSlug(`${baseSlug}-${counter}`);
      }
    }
  }

  const slugConflict = useMemo(() => {
    const clean = slug.trim().toLowerCase();
    if (!clean) return false;
    return existingProducts.some(
      (p) => p.slug === clean && (!isEdit || p.id !== initialProduct.id)
    );
  }, [existingProducts, slug, isEdit, initialProduct]);

  const numericPrice = useMemo(
    () => (priceDigits === '' ? NaN : Number(priceDigits)),
    [priceDigits]
  );

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) || null,
    [categories, categoryId]
  );

  const existingResolvedSrc = useMemo(() => {
    if (imageRemoved) return '';
    if (initialProduct) {
      return getProductImageUrl({
        ...initialProduct,
        image_url: uploadedPath,
      });
    }
    return uploadedPath ? resolveBackendAssetUrl(uploadedPath) : '';
  }, [imageRemoved, uploadedPath, initialProduct]);

  const previewImageSrc = useMemo(() => {
    if (imageMode === 'url') return imageUrlInput.trim();
    if (pendingDataUrl) return pendingDataUrl;
    return existingResolvedSrc;
  }, [imageMode, imageUrlInput, pendingDataUrl, existingResolvedSrc]);

  const cropSourceUrl = rawSourceDataUrl || existingResolvedSrc;

  async function handleSelectFile(file) {
    if (!file) return;
    setErrorMsg('');
    try {
      const highResSource = await compressImageFile(file, {
        maxDimension: 1500,
        quality: 0.9,
      });
      setRawSourceDataUrl(highResSource);
      setPendingDataUrl(highResSource);
      setPendingFileName(file.name);
      setImageRemoved(false);
      setIsAdjustingPhoto(true);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memproses foto menu.');
    }
  }

  function handleClearImage() {
    setRawSourceDataUrl('');
    setPendingDataUrl('');
    setPendingFileName('');
    setUploadedPath('');
    setImageUrlInput('');
    setImageRemoved(true);
    setIsAdjustingPhoto(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = name.trim();
    const trimmedSlug = slugifyMenuName(slug || trimmedName);

    if (trimmedName.length < 2) {
      setErrorMsg('Nama menu minimal 2 karakter.');
      return;
    }
    if (!trimmedSlug) {
      setErrorMsg('Kode slug menu tidak valid.');
      return;
    }
    if (slugConflict) {
      setErrorMsg(
        `Kode slug "${trimmedSlug}" sudah dipakai menu lain. Silakan ubah nama atau kode slug.`
      );
      setShowSlugEditor(true);
      return;
    }
    if (!categoryId) {
      setErrorMsg('Silakan pilih kategori minuman terlebih dahulu.');
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setErrorMsg('Masukkan harga jual menu yang valid.');
      return;
    }
    if (numericPrice > 1_000_000) {
      setErrorMsg('Harga menu maksimal Rp 1.000.000.');
      return;
    }

    if (imageMode === 'url' && imageUrlInput.trim()) {
      try {
        const parsed = new URL(imageUrlInput.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          throw new Error('invalid');
        }
      } catch {
        setErrorMsg('Link URL foto harus diawali http:// atau https://');
        return;
      }
    }

    setSubmitting(true);
    try {
      let finalImageUrl = null;
      if (imageMode === 'url') {
        finalImageUrl = imageUrlInput.trim() || null;
      } else if (pendingDataUrl) {
        const uploadRes = await apiRequest('/menu/upload-image', {
          method: 'POST',
          body: JSON.stringify({
            data_url: pendingDataUrl,
            slug: trimmedSlug,
          }),
        });
        finalImageUrl = uploadRes.data?.image_url || null;
      } else if (!imageRemoved) {
        finalImageUrl = uploadedPath || null;
      }

      const res = await apiRequest(
        isEdit ? `/menu/products/${initialProduct.id}` : '/menu/products',
        {
          method: isEdit ? 'PATCH' : 'POST',
          body: JSON.stringify({
            category_id: categoryId,
            name: trimmedName,
            slug: trimmedSlug,
            description: description.trim(),
            price: numericPrice,
            image_url: finalImageUrl,
            is_favorite: isFavorite,
            is_available: isAvailable,
          }),
        }
      );

      onSaved(res.data, isEdit, res.message);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyimpan data menu.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso-950/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="animate-slide-up relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-cream-50 shadow-2xl ring-1 ring-cream-200 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-cream-200 bg-white px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-espresso-900 text-amber-cta shadow-2xs">
              {isEdit ? (
                <PencilLine className="h-4 w-4" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-espresso-900">
                {isEdit ? 'Edit Detail Menu' : 'Tambah Menu Baru'}
              </h2>
              <p className="text-[11px] text-coffee-500">
                {isEdit
                  ? `Perbarui informasi, harga, atau foto untuk ${initialProduct.name}`
                  : 'Lengkapi detail minuman baru agar langsung tampil rapi di katalog pelanggan'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Tutup form menu"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-cream-100 text-espresso-900 transition hover:bg-cream-200 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 sm:p-6"
        >
          {errorMsg && (
            <div className="mb-4 flex items-start gap-2.5 rounded-2xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 ring-1 ring-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Column: Main Inputs */}
            <div className="space-y-4 lg:col-span-7">
              <div className="space-y-3 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="menu-name-input"
                      className="text-xs font-extrabold text-espresso-900"
                    >
                      Nama Menu <span className="text-red-600">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowSlugEditor((v) => !v)}
                      className="cursor-pointer text-[11px] font-bold text-caramel-600 hover:underline"
                    >
                      {showSlugEditor ? 'Sembunyikan kode slug' : 'Atur kode slug'}
                    </button>
                  </div>
                  <input
                    id="menu-name-input"
                    type="text"
                    required
                    maxLength={140}
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="Contoh: Caramel Macchiato Oat"
                    className="w-full rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs font-semibold text-espresso-900 ring-1 ring-cream-200 placeholder:font-normal placeholder:text-coffee-500/70 focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none"
                  />
                  {!showSlugEditor && slug && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-coffee-500">
                      <span>Kode sistem otomatis:</span>
                      <code className="rounded-md bg-cream-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-espresso-900">
                        {slug}
                      </code>
                    </p>
                  )}
                </div>

                {showSlugEditor && (
                  <div className="border-t border-cream-100 pt-2.5">
                    <div className="mb-1 flex items-center justify-between">
                      <label
                        htmlFor="menu-slug-input"
                        className="text-[11px] font-bold text-coffee-700"
                      >
                        Kode Unik Menu (Slug URL)
                      </label>
                      {manualSlug && !isEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setManualSlug(false);
                            setSlug(slugifyMenuName(name));
                          }}
                          className="cursor-pointer text-[10px] font-bold text-caramel-600 hover:underline"
                        >
                          Ikuti nama otomatis
                        </button>
                      )}
                    </div>
                    <input
                      id="menu-slug-input"
                      type="text"
                      value={slug}
                      onChange={(e) => {
                        setManualSlug(true);
                        setSlug(
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]+/g, '-')
                        );
                      }}
                      placeholder="caramel-macchiato-oat"
                      className={`w-full rounded-xl bg-cream-50 px-3 py-2 font-mono text-xs ring-1 focus:bg-white focus:ring-2 focus:outline-none ${
                        slugConflict
                          ? 'text-red-800 ring-red-300 focus:ring-red-500'
                          : 'text-espresso-900 ring-cream-200 focus:ring-amber-cta'
                      }`}
                    />
                    {slugConflict && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600">
                        Kode slug ini sudah dipakai menu lain.
                      </p>
                    )}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="menu-category-select"
                      className="mb-1.5 block text-xs font-extrabold text-espresso-900"
                    >
                      Kategori <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="menu-category-select"
                      required
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full cursor-pointer rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs font-bold text-espresso-900 ring-1 ring-cream-200 focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none"
                    >
                      <option value="" disabled>
                        Pilih kategori...
                      </option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="menu-price-input"
                      className="mb-1.5 block text-xs font-extrabold text-espresso-900"
                    >
                      Harga Jual <span className="text-red-600">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <span className="pointer-events-none absolute left-3.5 text-xs font-extrabold text-coffee-500">
                        Rp
                      </span>
                      <input
                        id="menu-price-input"
                        type="text"
                        inputMode="numeric"
                        required
                        value={formatThousandDigits(priceDigits)}
                        onChange={(e) =>
                          setPriceDigits(
                            e.target.value.replace(/\D/g, '').slice(0, 7)
                          )
                        }
                        placeholder="15.000"
                        className="w-full rounded-xl bg-cream-50 py-2.5 pr-3.5 pl-9 text-xs font-extrabold text-espresso-900 ring-1 ring-cream-200 placeholder:font-normal placeholder:text-coffee-500/70 focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-coffee-500">
                    Pilih Cepat Harga Umum:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_PRICES.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setPriceDigits(String(preset))}
                        className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          numericPrice === preset
                            ? 'bg-espresso-900 text-amber-cta shadow-2xs'
                            : 'bg-cream-100 text-coffee-700 hover:bg-cream-200'
                        }`}
                      >
                        {formatRupiah(preset)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="menu-desc-input"
                      className="text-xs font-extrabold text-espresso-900"
                    >
                      Deskripsi Menu
                    </label>
                    <span className="text-[10px] font-semibold text-coffee-500">
                      {description.length}/240
                    </span>
                  </div>
                  <textarea
                    id="menu-desc-input"
                    rows={3}
                    maxLength={240}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Jelaskan cita rasa atau komposisi singkat minuman (contoh: Perpaduan espresso arabika, susu oat creamy, dan saus karamel gurih)."
                    className="w-full resize-none rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs leading-relaxed text-espresso-900 ring-1 ring-cream-200 placeholder:text-coffee-500/70 focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setIsAvailable((v) => !v)}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl p-3.5 text-left ring-1 transition ${
                    isAvailable
                      ? 'bg-emerald-50/70 ring-emerald-300'
                      : 'bg-white ring-cream-200 hover:bg-cream-100/60'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      isAvailable
                        ? 'bg-emerald-600 text-white'
                        : 'bg-cream-100 text-coffee-500'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-espresso-900">
                      {isAvailable ? 'Stok Tersedia' : 'Stok Habis'}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-coffee-500">
                      {isAvailable
                        ? 'Langsung bisa dipesan pelanggan & kasir'
                        : 'Disembunyikan dari pesanan mandiri'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setIsFavorite((v) => !v)}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl p-3.5 text-left ring-1 transition ${
                    isFavorite
                      ? 'bg-amber-cta/15 ring-amber-cta'
                      : 'bg-white ring-cream-200 hover:bg-cream-100/60'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      isFavorite
                        ? 'bg-amber-cta text-espresso-900'
                        : 'bg-cream-100 text-coffee-500'
                    }`}
                  >
                    <Star
                      className={`h-4 w-4 ${isFavorite ? 'fill-espresso-900' : ''}`}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-espresso-900">
                      Menu Favorit
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-coffee-500">
                      {isFavorite
                        ? 'Tampil di Beranda & urutan rekomendasi'
                        : 'Klik untuk jadikan rekomendasi barista'}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Right Column: Photo Upload & Preview */}
            <MenuPhotoUploader
              imageMode={imageMode}
              setImageMode={setImageMode}
              imageUrlInput={imageUrlInput}
              onChangeUrlInput={(val) => {
                setImageUrlInput(val);
                setImageRemoved(false);
              }}
              pendingFileName={pendingFileName}
              previewImageSrc={previewImageSrc}
              cropSourceUrl={cropSourceUrl}
              isAdjustingPhoto={isAdjustingPhoto}
              setIsAdjustingPhoto={setIsAdjustingPhoto}
              onCroppedChange={setPendingDataUrl}
              onSelectFile={handleSelectFile}
              onClearImage={handleClearImage}
              previewName={name.trim()}
              previewDescription={description.trim()}
              previewCategoryName={selectedCategory?.name}
              previewPrice={numericPrice}
              isAvailable={isAvailable}
              isFavorite={isFavorite}
            />
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-cream-200 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="cursor-pointer rounded-xl bg-white px-5 py-3 text-xs font-bold text-coffee-700 ring-1 ring-cream-200 transition hover:bg-cream-100 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-cta px-6 py-3 text-xs font-extrabold text-espresso-900 shadow-sm transition hover:bg-amber-hover active:scale-[0.99] disabled:opacity-60"
            >
              {submitting
                ? 'Menyimpan Menu...'
                : isEdit
                ? 'Simpan Perubahan Menu'
                : 'Simpan & Tampilkan Menu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
