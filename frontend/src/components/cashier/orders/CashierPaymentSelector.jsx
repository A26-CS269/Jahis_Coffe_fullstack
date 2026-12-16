import { Banknote, QrCode } from 'lucide-react';
import { formatRupiah } from '../../../services/api.js';
import { formatThousandDigits } from '../../../utils/imageCompressor.js';

const CASH_DENOMINATIONS = [20000, 50000, 100000];

export default function CashierPaymentSelector({
  paymentMethod,
  setPaymentMethod,
  total,
  cashReceivedDigits,
  setCashReceivedDigits,
  cashReceived,
  isCashShort,
  changeAmount,
}) {
  return (
    <div className="space-y-2.5">
      <p className="text-xs font-extrabold text-espresso-900">
        Metode Pembayaran Pembeli di Kasir
      </p>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setPaymentMethod('cashier')}
          className={`flex cursor-pointer items-start gap-3 rounded-2xl p-3.5 text-left ring-1 transition ${
            paymentMethod === 'cashier'
              ? 'bg-emerald-50/80 shadow-2xs ring-2 ring-emerald-500'
              : 'bg-cream-50/60 ring-cream-200 hover:bg-cream-100/70'
          }`}
        >
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              paymentMethod === 'cashier'
                ? 'bg-emerald-600 text-white'
                : 'bg-white text-coffee-700 ring-1 ring-cream-200'
            }`}
          >
            <Banknote className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-extrabold text-espresso-900">
                Bayar Tunai (Cash)
              </p>
              {paymentMethod === 'cashier' && (
                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-extrabold text-white">
                  Dipilih
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-coffee-600">
              Pembeli bayar uang cash ke kasir. Pesanan langsung masuk antrean
              barista.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setPaymentMethod('qris')}
          className={`flex cursor-pointer items-start gap-3 rounded-2xl p-3.5 text-left ring-1 transition ${
            paymentMethod === 'qris'
              ? 'bg-amber-cta/15 shadow-2xs ring-2 ring-amber-cta'
              : 'bg-cream-50/60 ring-cream-200 hover:bg-cream-100/70'
          }`}
        >
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              paymentMethod === 'qris'
                ? 'bg-espresso-900 text-amber-cta'
                : 'bg-white text-coffee-700 ring-1 ring-cream-200'
            }`}
          >
            <QrCode className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-extrabold text-espresso-900">
                Scan QRIS di Kasir
              </p>
              {paymentMethod === 'qris' && (
                <span className="rounded-full bg-espresso-900 px-2 py-0.5 text-[9px] font-extrabold text-amber-cta">
                  Dipilih
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-coffee-600">
              Tampilkan kode QRIS di layar kasir agar pembeli tinggal scan &amp;
              bayar.
            </p>
          </div>
        </button>
      </div>

      {/* Kalkulator Kembalian Tunai */}
      {paymentMethod === 'cashier' && total > 0 && (
        <div className="rounded-2xl bg-emerald-50/60 p-3.5 ring-1 ring-emerald-200">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold text-espresso-900">
                Hitung Kembalian Tunai (Opsional)
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCashReceivedDigits('')}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    cashReceivedDigits === ''
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white text-coffee-700 ring-1 ring-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  Uang Pas ({formatRupiah(total)})
                </button>
                {CASH_DENOMINATIONS.filter((nom) => nom >= total).map((nom) => (
                  <button
                    key={nom}
                    type="button"
                    onClick={() => setCashReceivedDigits(String(nom))}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      cashReceived === nom
                        ? 'bg-emerald-700 text-white'
                        : 'bg-white text-coffee-700 ring-1 ring-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    {formatRupiah(nom)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative w-36">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[11px] font-extrabold text-coffee-500">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatThousandDigits(cashReceivedDigits)}
                  onChange={(e) =>
                    setCashReceivedDigits(
                      e.target.value.replace(/\D/g, '').slice(0, 7)
                    )
                  }
                  placeholder="Nominal uang"
                  aria-label="Nominal uang tunai diterima"
                  className="w-full rounded-xl bg-white py-2 pr-2.5 pl-8 text-xs font-extrabold text-espresso-900 ring-1 ring-emerald-200 placeholder:font-normal focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="min-w-[105px] text-right">
                <p className="text-[10px] font-bold text-coffee-600 uppercase">
                  {isCashShort ? 'Kurang' : 'Kembalian'}
                </p>
                <p
                  className={`text-sm font-extrabold ${
                    isCashShort ? 'text-red-600' : 'text-emerald-800'
                  }`}
                >
                  {isCashShort
                    ? formatRupiah(total - cashReceived)
                    : formatRupiah(changeAmount)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
