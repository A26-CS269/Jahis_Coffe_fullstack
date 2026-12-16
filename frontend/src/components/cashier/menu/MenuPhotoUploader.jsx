import {
  Coffee,
  Crop,
  ImagePlus,
  Link2,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { formatRupiah } from '../../../services/api.js';
import MenuPhotoCropper from './MenuPhotoCropper.jsx';

export default function MenuPhotoUploader({
  imageMode,
  setImageMode,
  imageUrlInput,
  onChangeUrlInput,
  pendingFileName,
  previewImageSrc,
  cropSourceUrl,
  isAdjustingPhoto,
  setIsAdjustingPhoto,
  onCroppedChange,
  onSelectFile,
  onClearImage,
  previewName,
  previewDescription,
  previewCategoryName,
  previewPrice,
  isAvailable,
  isFavorite,
}) {
  const fileInputRef = useRef(null);
  const [draggingFile, setDraggingFile] = useState(false);

  function handleClear() {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClearImage();
  }

  const activeCropSource = cropSourceUrl || previewImageSrc;

  return (
    <div className="space-y-4 lg:col-span-5">
      <div className="space-y-3 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-espresso-900">
            Foto Minuman
          </span>
          <div className="inline-flex rounded-lg bg-cream-100 p-0.5">
            <button
              type="button"
              onClick={() => setImageMode('upload')}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-bold transition ${
                imageMode === 'upload'
                  ? 'bg-white text-espresso-900 shadow-2xs'
                  : 'text-coffee-500 hover:text-espresso-900'
              }`}
            >
              <Upload className="h-3 w-3" />
              Upload
            </button>
            <button
              type="button"
              onClick={() => {
                setImageMode('url');
                setIsAdjustingPhoto(false);
              }}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-bold transition ${
                imageMode === 'url'
                  ? 'bg-white text-espresso-900 shadow-2xs'
                  : 'text-coffee-500 hover:text-espresso-900'
              }`}
            >
              <Link2 className="h-3 w-3" />
              Link URL
            </button>
          </div>
        </div>

        {imageMode === 'upload' ? (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => onSelectFile(e.target.files?.[0])}
              className="hidden"
            />
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDraggingFile(true);
              }}
              onDragLeave={() => setDraggingFile(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDraggingFile(false);
                onSelectFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-3.5 text-center transition ${
                draggingFile
                  ? 'border-amber-cta bg-amber-cta/10'
                  : 'border-cream-200 bg-cream-50/70 hover:border-caramel-500 hover:bg-cream-100/60'
              }`}
            >
              <ImagePlus className="h-5 w-5 text-caramel-600" />
              <p className="mt-1 text-xs font-bold text-espresso-900">
                {pendingFileName
                  ? `Ganti Foto (${pendingFileName})`
                  : 'Klik atau tarik foto minuman ke sini'}
              </p>
              <p className="mt-0.5 text-[10px] text-coffee-500">
                JPG, PNG, atau WebP • Bisa diatur posisi &amp; zoom
              </p>
            </div>
          </div>
        ) : (
          <div>
            <input
              type="url"
              value={imageUrlInput}
              onChange={(e) => onChangeUrlInput(e.target.value)}
              placeholder="https://contoh.com/foto-minuman.jpg"
              className="w-full rounded-xl bg-cream-50 px-3 py-2.5 text-xs text-espresso-900 ring-1 ring-cream-200 placeholder:text-coffee-500/70 focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none"
            />
            <p className="mt-1 text-[10px] text-coffee-500">
              Tempel tautan langsung ke gambar minuman (rasio 4:3 disarankan).
            </p>
          </div>
        )}

        {/* Tombol Buka Editor Geser & Zoom */}
        {activeCropSource && imageMode === 'upload' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setIsAdjustingPhoto((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-extrabold transition ${
                isAdjustingPhoto
                  ? 'bg-espresso-900 text-amber-cta'
                  : 'bg-amber-cta/20 text-espresso-900 ring-1 ring-amber-cta hover:bg-amber-cta/35'
              }`}
            >
              <Crop className="h-3.5 w-3.5" />
              {isAdjustingPhoto
                ? 'Tutup Pengatur Posisi'
                : 'Sesuaikan Posisi & Zoom Foto'}
            </button>

            <button
              type="button"
              onClick={handleClear}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-red-600 hover:underline"
            >
              <Trash2 className="h-3 w-3" />
              Hapus Foto
            </button>
          </div>
        )}

        {previewImageSrc && imageMode === 'url' && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-red-600 hover:underline"
          >
            <Trash2 className="h-3 w-3" />
            Hapus tautan foto
          </button>
        )}

        {/* Editor Interaktif Geser Atas/Bawah/Kiri/Kanan & Perbesar/Perkecil */}
        {isAdjustingPhoto && activeCropSource && imageMode === 'upload' && (
          <MenuPhotoCropper
            sourceUrl={activeCropSource}
            onCroppedChange={onCroppedChange}
            onDone={() => setIsAdjustingPhoto(false)}
          />
        )}
      </div>

      {/* Live Customer Card Preview */}
      <div className="rounded-2xl bg-cream-100/70 p-3.5 ring-1 ring-cream-200">
        <p className="mb-2 text-[10px] font-extrabold tracking-wider text-coffee-500 uppercase">
          Pratinjau Kartu di Halaman Menu
        </p>

        <div className="rounded-2xl bg-white p-3 shadow-xs ring-1 ring-cream-200/90">
          <div className="relative mb-2.5 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl bg-cream-100">
            {previewImageSrc ? (
              <img
                src={previewImageSrc}
                alt={previewName || 'Pratinjau menu'}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className={`h-full w-full object-cover ${
                  isAvailable ? '' : 'opacity-50 grayscale'
                }`}
              />
            ) : (
              <Coffee className="h-10 w-10 text-caramel-500/60" />
            )}

            {isFavorite && (
              <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-espresso-900/85 px-2 py-0.5 text-[10px] font-bold text-amber-cta">
                <Star className="h-2.5 w-2.5 fill-amber-cta" />
                Favorit
              </span>
            )}

            {!isAvailable && (
              <span className="absolute top-2 right-2 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                Habis
              </span>
            )}
          </div>

          <span className="inline-block rounded-md bg-cream-100 px-2 py-0.5 text-[10px] font-semibold text-coffee-700">
            {previewCategoryName || 'Kategori'}
          </span>

          <h3 className="mt-1 line-clamp-1 text-sm font-extrabold text-espresso-900">
            {previewName || 'Nama Menu Baru'}
          </h3>

          <p className="mt-0.5 line-clamp-2 min-h-[1.8rem] text-[11px] leading-relaxed text-coffee-500">
            {previewDescription ||
              'Deskripsi cita rasa minuman akan tampil di sini.'}
          </p>

          <div className="mt-2.5 flex items-center justify-between border-t border-cream-100 pt-2">
            <span className="text-sm font-extrabold text-espresso-900">
              {!Number.isNaN(previewPrice) && previewPrice >= 0
                ? formatRupiah(previewPrice)
                : 'Rp 0'}
            </span>
            <span className="rounded-lg bg-amber-cta px-2.5 py-1 text-[10px] font-extrabold text-espresso-900">
              + Pesan
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
