import { QrCode } from 'lucide-react';
import { formatRupiah } from '../../services/api.js';
import { StoreStatusNoticeBox } from '../orders/StoreStatusNoticeBox.jsx';

export default function CartSummaryPanel({
  totalItems,
  totalAmount,
  submitting,
  errorMsg,
  storeStatus,
}) {
  return (
    <div className="space-y-4 lg:sticky lg:top-24 lg:col-span-5">
      <StoreStatusNoticeBox storeStatus={storeStatus} />
      <div className="space-y-3 rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200">
        <h2 className="text-sm font-extrabold text-espresso-900">
          Metode Pembayaran Mandiri
        </h2>

        <div className="flex items-center gap-3 rounded-xl bg-amber-cta/15 p-3.5 ring-1 ring-amber-cta">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-espresso-900 shadow-2xs">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-espresso-900">
              Pembayaran QRIS JahisCoffee
            </p>
            <p className="text-[11px] text-coffee-700">
              Scan kode QRIS dengan mobile banking atau e-wallet (BCA, GoPay,
              OVO, DANA, ShopeePay, dll).
            </p>
          </div>
        </div>

        <p className="rounded-xl bg-cream-50 px-3.5 py-2.5 text-[11px] text-coffee-600 ring-1 ring-cream-200/70">
          Ingin bayar <strong>Cash / Tunai</strong>? Silakan pesan langsung ke
          kasir kami agar pesanan dimasukkan oleh kasir.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 ring-1 ring-red-200">
          {errorMsg}
        </div>
      )}

      <div className="rounded-2xl bg-espresso-900 p-5 text-white shadow-lg">
        <div className="space-y-2 border-b border-white/10 pb-3 text-xs text-cream-200">
          <div className="flex justify-between">
            <span>Jumlah Minuman</span>
            <span className="font-bold text-white">{totalItems} cup</span>
          </div>
          <div className="flex justify-between">
            <span>Pengambilan</span>
            <span className="font-bold text-white">Ambil Mandiri</span>
          </div>
          <div className="flex justify-between">
            <span>Biaya Layanan</span>
            <span className="font-bold text-emerald-300">Gratis</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs font-medium text-cream-100">
            Total Pembayaran
          </span>
          <span className="text-xl font-extrabold text-amber-cta">
            {formatRupiah(totalAmount)}
          </span>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-4 w-full cursor-pointer rounded-xl bg-amber-cta py-3.5 text-xs font-extrabold text-espresso-900 shadow transition hover:bg-amber-hover active:scale-[0.99] disabled:opacity-60 sm:text-sm"
        >
          {submitting ? 'Membuka QRIS...' : 'Bayar Sekarang dengan QRIS'}
        </button>
      </div>
    </div>
  );
}
