import { AlertTriangle, Clock, Moon } from 'lucide-react';

export function StoreStatusNoticeBox({ storeStatus }) {
  if (!storeStatus || storeStatus.effective_status === 'open') return null;

  const isPrayer = storeStatus.effective_status === 'prayer_break';

  return (
    <div
      className={`flex items-start gap-2.5 rounded-2xl p-3.5 text-xs leading-relaxed ring-1 ${
        isPrayer
          ? 'bg-amber-50 text-amber-950 ring-amber-300'
          : 'bg-rose-50 text-rose-950 ring-rose-200'
      }`}
    >
      {isPrayer ? (
        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      ) : (
        <Moon className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
      )}
      <div>
        <p className="font-extrabold">
          {isPrayer
            ? 'Kasir / Barista Sedang Sholat Sebentar'
            : 'Pemberitahuan: Kafe Saat Ini Sedang Tutup'}
        </p>
        <p className="mt-0.5 text-[11px] opacity-90">
          {isPrayer
            ? 'Kamu tetap bisa memesan sekarang — mohon tunggu beberapa saat lagi sampai kasir/barista selesai sholat untuk memproses pesananmu.'
            : 'Jadwal buka formal 07.00–17.00 WIB (fleksibel saat masa ujian). Kamu tetap bisa memesan online sekarang, namun pesanan baru akan diproses saat kedai buka kembali.'}
        </p>
        {storeStatus.custom_note && (
          <p className="mt-1 font-bold">
            Info Kasir: &ldquo;{storeStatus.custom_note}&rdquo;
          </p>
        )}
      </div>
    </div>
  );
}

export function StoreNoticeConfirmModal({
  storeStatus,
  onConfirm,
  onCancel,
}) {
  if (!storeStatus) return null;
  const isPrayer = storeStatus.effective_status === 'prayer_break';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-espresso-950/65 p-4 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        className="animate-slide-up w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-cream-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 ${
              isPrayer
                ? 'bg-amber-50 text-amber-700 ring-amber-200'
                : 'bg-rose-50 text-rose-700 ring-rose-200'
            }`}
          >
            {isPrayer ? (
              <Clock className="h-5 w-5" />
            ) : (
              <AlertTriangle className="h-5 w-5" />
            )}
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-espresso-900">
              {isPrayer
                ? 'Kasir & Barista Sedang Sholat'
                : 'Kafe Saat Ini Sedang Tutup'}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-coffee-700">
              {isPrayer
                ? 'Pesanan online tetap bisa dibuat sekarang, namun mohon tunggu beberapa saat lagi hingga kasir/barista selesai menunaikan sholat.'
                : 'Jam operasional formal kafe adalah 07.00–17.00 WIB (fleksibel saat masa ujian). Kamu tetap bisa memesan online sekarang, namun pesanan baru akan diproses saat kedai dibuka kembali oleh kasir.'}
            </p>
            {storeStatus.custom_note && (
              <p className="mt-2.5 rounded-xl bg-cream-100 px-3 py-2 text-xs font-bold text-espresso-900">
                Info Kasir: {storeStatus.custom_note}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-xl bg-cream-100 px-4 py-2.5 text-xs font-bold text-espresso-900 hover:bg-cream-200"
          >
            Nanti Saja
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="cursor-pointer rounded-xl bg-amber-cta px-5 py-2.5 text-xs font-extrabold text-espresso-900 shadow-xs hover:bg-amber-hover"
          >
            Mengerti, Tetap Pesan Sekarang
          </button>
        </div>
      </div>
    </div>
  );
}
