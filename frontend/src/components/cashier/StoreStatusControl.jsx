import {
  Camera,
  CheckCircle2,
  Clock,
  MessageSquareText,
  Moon,
  PauseCircle,
  Send,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStoreStatus } from '../../context/StoreStatusContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest } from '../../services/api.js';
import CafeGalleryManagerModal from '../about/CafeGalleryManagerModal.jsx';

const MODE_BUTTONS = [
  {
    mode: 'open',
    label: 'Buka Sekarang (Fleksibel)',
    desc: 'Tetap buka termasuk malam masa ujian',
    icon: CheckCircle2,
    activeClass: 'bg-emerald-600 text-white ring-emerald-600 shadow-xs',
  },
  {
    mode: 'prayer_break',
    label: 'Sedang Sholat',
    desc: 'Info kasir/barista istirahat sholat sebentar',
    icon: PauseCircle,
    activeClass: 'bg-amber-cta text-espresso-900 ring-amber-cta shadow-xs',
  },
  {
    mode: 'closed',
    label: 'Tutup Toko',
    desc: 'Info kafe tutup (tetap bisa pesan online)',
    icon: Moon,
    activeClass: 'bg-rose-600 text-white ring-rose-600 shadow-xs',
  },
  {
    mode: 'auto',
    label: 'Jadwal Formal (07.00–17.00)',
    desc: 'Otomatis buka 07.00–17.00 WIB',
    icon: Clock,
    activeClass: 'bg-espresso-900 text-amber-cta ring-espresso-900 shadow-xs',
  },
];

const QUICK_NOTES = [
  'Tunggu ~15 menit selesai sholat ya',
  'Malam ini buka spesial masa ujian!',
  'Buka kembali besok pukul 07.00 WIB',
];

export default function StoreStatusControl() {
  const { storeStatus, updatingStatus, changeStoreStatus } = useStoreStatus();
  const { showToast } = useToast();
  const [noteInput, setNoteInput] = useState(storeStatus?.custom_note || '');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [cafePhotos, setCafePhotos] = useState([]);

  async function handleOpenCafeGallery() {
    setGalleryOpen(true);
    try {
      const res = await apiRequest('/store/gallery');
      if (Array.isArray(res.data)) {
        setCafePhotos(res.data);
      }
    } catch {
      // Abaikan bila belum termuat
    }
  }

  useEffect(() => {
    setNoteInput(storeStatus?.custom_note || '');
  }, [storeStatus?.custom_note]);

  const effective = storeStatus?.effective_status || 'open';

  const statusPill =
    effective === 'open'
      ? {
          text: storeStatus?.is_extended_hours
            ? 'Buka (Fleksibel / Malam)'
            : 'Sedang Buka',
          cls: 'bg-emerald-100 text-emerald-900 ring-emerald-300',
          dot: 'bg-emerald-500',
        }
      : effective === 'prayer_break'
      ? {
          text: 'Sedang Istirahat Sholat',
          cls: 'bg-amber-100 text-amber-950 ring-amber-300',
          dot: 'bg-amber-500',
        }
      : {
          text: 'Toko Sedang Tutup',
          cls: 'bg-rose-100 text-rose-900 ring-rose-300',
          dot: 'bg-rose-600',
        };

  async function handleSelectMode(nextMode, overrideNote) {
    const noteToSend =
      overrideNote !== undefined ? overrideNote : noteInput.trim();
    try {
      const res = await changeStoreStatus({
        mode: nextMode,
        custom_note: noteToSend,
      });
      showToast(res.message || 'Status operasional kedai diperbarui');
    } catch (err) {
      showToast(err.message || 'Gagal mengubah status toko', 'error');
    }
  }

  return (
    <div className="space-y-3.5 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold text-espresso-900">
            Kontrol Status Operasional Kedai
          </h2>
          <p className="text-[11px] text-coffee-500">
            Jam formal <strong>07.00–17.00 WIB</strong> (fleksibel bisa buka
            malam saat masa ujian). Klik 1 tombol di bawah untuk memberi info
            real-time ke pembeli online.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenCafeGallery}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-cream-100 px-3 py-1 text-xs font-extrabold text-espresso-900 ring-1 ring-cream-200 transition hover:bg-amber-cta/25 hover:ring-amber-cta"
          >
            <Camera className="h-3.5 w-3.5 text-caramel-600" />
            Foto Kafe (Tentang Jahis)
          </button>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ring-1 ${statusPill.cls}`}
          >
            <span className={`h-2 w-2 rounded-full ${statusPill.dot}`} />
            Status Live: {statusPill.text}
          </span>
        </div>
      </div>

      {/* 4 Quick Status Mode Buttons */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {MODE_BUTTONS.map(({ mode, label, desc, icon: Icon, activeClass }) => {
          const isSelected = storeStatus?.mode === mode;
          return (
            <button
              key={mode}
              type="button"
              disabled={updatingStatus}
              onClick={() => handleSelectMode(mode)}
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-left ring-1 transition disabled:opacity-60 ${
                isSelected
                  ? activeClass
                  : 'bg-cream-50/70 text-espresso-900 ring-cream-200 hover:bg-cream-100'
              }`}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold leading-snug">{label}</p>
                <p
                  className={`mt-0.5 text-[10px] leading-snug ${
                    isSelected ? 'opacity-90' : 'text-coffee-500'
                  }`}
                >
                  {desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Custom Note Input & Quick Note Chips */}
      <div className="space-y-2 border-t border-cream-100 pt-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSelectMode(storeStatus?.mode || 'auto', noteInput.trim());
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <MessageSquareText className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-coffee-500" />
            <input
              type="text"
              maxLength={160}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Pesan info tambahan untuk pembeli (contoh: Selesai sholat pukul 12.25 WIB / Malam ini buka s/d 22.00)..."
              className="w-full rounded-xl bg-cream-50 py-2 pr-3 pl-9 text-xs text-espresso-900 ring-1 ring-cream-200 focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none"
            />
          </div>
          <div className="flex gap-1.5">
            <button
              type="submit"
              disabled={updatingStatus}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-espresso-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-coffee-700 disabled:opacity-50"
            >
              <Send className="h-3 w-3 text-amber-cta" />
              Simpan Pesan Info
            </button>
            {storeStatus?.custom_note && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => {
                  setNoteInput('');
                  handleSelectMode(storeStatus?.mode || 'auto', '');
                }}
                className="cursor-pointer rounded-xl bg-cream-100 px-3 py-2 text-xs font-bold text-coffee-700 hover:bg-cream-200"
              >
                Hapus
              </button>
            )}
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold text-coffee-500">
            Isi Cepat Info:
          </span>
          {QUICK_NOTES.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setNoteInput(preset)}
              className="cursor-pointer rounded-lg bg-cream-100 px-2 py-0.5 text-[10px] font-semibold text-espresso-900 hover:bg-cream-200"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>
      {galleryOpen && (
        <CafeGalleryManagerModal
          photos={cafePhotos}
          onPhotosChange={(nextList) => setCafePhotos(nextList)}
          onClose={() => setGalleryOpen(false)}
        />
      )}
    </div>
  );
}
