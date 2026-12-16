import { Clock, Moon, Sparkles } from 'lucide-react';
import { useStoreStatus } from '../../context/StoreStatusContext.jsx';

export default function StoreStatusBanner() {
  const { storeStatus } = useStoreStatus();
  if (!storeStatus) return null;

  const { effective_status, is_extended_hours, custom_note } = storeStatus;

  if (effective_status === 'prayer_break') {
    return (
      <div className="border-b border-amber-300/80 bg-amber-50 text-amber-950">
        <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-2.5 text-xs sm:items-center sm:px-6 lg:px-8">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-cta/30 text-espresso-900 sm:mt-0">
            <Clock className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1 leading-relaxed">
            <strong className="font-extrabold">
              Kasir &amp; Barista Sedang Istirahat Sholat Sebentar:
            </strong>{' '}
            <span>
              Kamu <strong>tetap bisa memesan online sekarang</strong> — mohon
              tunggu beberapa saat lagi, pesananmu langsung dibuat begitu selesai
              sholat.
            </span>
            {custom_note && (
              <span className="ml-1.5 inline-block rounded-md bg-amber-200/70 px-2 py-0.5 text-[11px] font-bold text-espresso-900">
                Info Kasir: {custom_note}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (effective_status === 'closed') {
    return (
      <div className="border-b border-rose-200 bg-rose-50 text-rose-950">
        <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-2.5 text-xs sm:items-center sm:px-6 lg:px-8">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-200/80 text-rose-900 sm:mt-0">
            <Moon className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1 leading-relaxed">
            <strong className="font-extrabold">
              Pemberitahuan — Kafe Saat Ini Sedang Tutup:
            </strong>{' '}
            <span>
              Jadwal buka formal <strong>07.00–17.00 WIB</strong> (fleksibel saat
              masa ujian). Kamu <strong>tetap bisa pesan online</strong>, namun
              pesanan baru diproses saat kedai buka kembali.
            </span>
            {custom_note && (
              <span className="ml-1.5 inline-block rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-rose-900 ring-1 ring-rose-200">
                Info Kasir: {custom_note}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (is_extended_hours || custom_note) {
    return (
      <div className="border-b border-emerald-200 bg-emerald-50/90 text-emerald-950">
        <div className="mx-auto flex max-w-6xl items-center gap-2.5 px-4 py-2 text-xs sm:px-6 lg:px-8">
          <Sparkles className="h-4 w-4 shrink-0 text-emerald-600" />
          <p className="leading-snug">
            <strong className="font-extrabold">
              {is_extended_hours
                ? 'JahisCoffee Buka Jam Fleksibel / Malam!'
                : 'Info Kedai:'}
            </strong>{' '}
            <span>
              {custom_note ||
                'Kedai sedang buka dan siap melayani pesananmu malam ini.'}
            </span>
          </p>
        </div>
      </div>
    );
  }

  return null;
}
