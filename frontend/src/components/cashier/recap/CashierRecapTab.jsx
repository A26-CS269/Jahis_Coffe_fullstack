import { Calendar, FileDown, TrendingUp } from 'lucide-react';
import { formatRupiah } from '../../../services/api.js';
import { formatReadableDate } from '../cashierConstants.js';

export default function CashierRecapTab({
  recapDate,
  setRecapDate,
  recapMonth,
  setRecapMonth,
  recapData,
  loadingRecap,
  exportingPdf,
  onExportPdf,
}) {
  return (
    <div className="space-y-5">
      {/* Controls Bar: Date, Month & Export PDF */}
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-coffee-700">
              <Calendar className="h-3.5 w-3.5 text-caramel-600" />
              Tanggal Harian
            </label>
            <input
              type="date"
              value={recapDate}
              onChange={(e) => {
                const nextDate = e.target.value;
                if (!nextDate) return;
                setRecapDate(nextDate);
                setRecapMonth(nextDate.slice(0, 7));
              }}
              className="w-full rounded-xl bg-cream-50 px-3 py-2 text-xs font-bold text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-coffee-700">
              <TrendingUp className="h-3.5 w-3.5 text-caramel-600" />
              Bulan Laporan
            </label>
            <input
              type="month"
              value={recapMonth}
              onChange={(e) => {
                if (e.target.value) setRecapMonth(e.target.value);
              }}
              className="w-full rounded-xl bg-cream-50 px-3 py-2 text-xs font-bold text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={exportingPdf || loadingRecap || !recapData}
          onClick={onExportPdf}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-cta px-4 py-2.5 text-xs font-extrabold text-espresso-900 shadow-xs transition hover:bg-amber-hover disabled:opacity-60"
        >
          <FileDown className="h-4 w-4" />
          {exportingPdf ? 'Membuat PDF...' : 'Download Laporan PDF'}
        </button>
      </div>

      {loadingRecap && !recapData ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-2xl bg-cream-100" />
          <div className="h-44 animate-pulse rounded-2xl bg-cream-100" />
        </div>
      ) : recapData ? (
        <>
          {/* Ringkasan Hari Ini vs Bulan Ini */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-amber-cta/20 px-3 py-1 text-[11px] font-extrabold text-espresso-900">
                  Penjualan Hari Ini ({formatReadableDate(recapData.date)})
                </span>
                <span className="text-xs font-bold text-coffee-500">
                  {recapData.today.confirmed_orders} Order Valid
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-espresso-900">
                {formatRupiah(recapData.today.total_revenue)}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-cream-100 pt-3 text-xs">
                <div className="rounded-xl bg-cream-50 p-2.5">
                  <p className="text-[11px] text-coffee-500">Via QRIS</p>
                  <p className="mt-0.5 font-extrabold text-espresso-900">
                    {formatRupiah(recapData.today.qris_revenue)}
                  </p>
                </div>
                <div className="rounded-xl bg-cream-50 p-2.5">
                  <p className="text-[11px] text-coffee-500">Tunai Kasir</p>
                  <p className="mt-0.5 font-extrabold text-espresso-900">
                    {formatRupiah(recapData.today.cashier_revenue)}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-coffee-500">
                Selesai: <strong>{recapData.today.completed_orders}</strong> •
                Pending Bayar: <strong>{recapData.today.pending_orders}</strong>{' '}
                • Batal: <strong>{recapData.today.cancelled_orders}</strong>
              </p>
            </div>

            <div className="rounded-2xl bg-espresso-900 p-5 text-white shadow-md">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold text-amber-cta">
                  Penjualan Bulan ({recapData.month})
                </span>
                <span className="text-xs font-bold text-cream-200">
                  {recapData.month_summary.confirmed_orders} Order Valid
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-amber-cta">
                {formatRupiah(recapData.month_summary.total_revenue)}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3 text-xs">
                <div className="rounded-xl bg-white/10 p-2.5">
                  <p className="text-[11px] text-cream-200">Via QRIS</p>
                  <p className="mt-0.5 font-extrabold text-white">
                    {formatRupiah(recapData.month_summary.qris_revenue)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-2.5">
                  <p className="text-[11px] text-cream-200">Tunai Kasir</p>
                  <p className="mt-0.5 font-extrabold text-white">
                    {formatRupiah(recapData.month_summary.cashier_revenue)}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-cream-200">
                Selesai:{' '}
                <strong>{recapData.month_summary.completed_orders}</strong> •
                Pending Bayar:{' '}
                <strong>{recapData.month_summary.pending_orders}</strong> •
                Batal:{' '}
                <strong>{recapData.month_summary.cancelled_orders}</strong>
              </p>
            </div>
          </div>

          {/* Menu Terlaris & Rekap Harian */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200 lg:col-span-5">
              <h2 className="text-sm font-extrabold text-espresso-900">
                Menu Terlaris Bulan Ini
              </h2>
              {(recapData.top_products_month || []).length === 0 ? (
                <p className="mt-4 text-xs text-coffee-500">
                  Belum ada penjualan bulan ini.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-cream-100 text-xs">
                  {recapData.top_products_month.map((item, idx) => (
                    <li
                      key={item.product_name}
                      className="flex items-center justify-between py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-cream-100 text-[11px] font-extrabold text-espresso-900">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-bold text-espresso-900">
                            {item.product_name}
                          </p>
                          <p className="text-[11px] text-coffee-500">
                            {item.qty_sold} cup terjual
                          </p>
                        </div>
                      </div>
                      <span className="font-extrabold text-caramel-600">
                        {formatRupiah(item.revenue)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200 lg:col-span-7">
              <h2 className="text-sm font-extrabold text-espresso-900">
                Rincian Pendapatan Harian ({recapData.month})
              </h2>
              {(recapData.daily_breakdown || []).length === 0 ? (
                <p className="mt-4 text-xs text-coffee-500">
                  Belum ada transaksi terkonfirmasi pada bulan ini.
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-cream-200 text-[11px] text-coffee-500">
                        <th className="py-2 pr-3 font-bold">Tanggal</th>
                        <th className="px-3 py-2 text-center font-bold">
                          Order
                        </th>
                        <th className="px-3 py-2 text-right font-bold">QRIS</th>
                        <th className="px-3 py-2 text-right font-bold">
                          Kasir
                        </th>
                        <th className="py-2 pl-3 text-right font-bold">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cream-100">
                      {recapData.daily_breakdown.map((d) => (
                        <tr key={d.date}>
                          <td className="py-2.5 pr-3 font-bold text-espresso-900">
                            {formatReadableDate(d.date)}
                          </td>
                          <td className="px-3 py-2.5 text-center text-coffee-700">
                            {d.orders_count}
                          </td>
                          <td className="px-3 py-2.5 text-right text-coffee-700">
                            {formatRupiah(d.qris_revenue)}
                          </td>
                          <td className="px-3 py-2.5 text-right text-coffee-700">
                            {formatRupiah(d.cashier_revenue)}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-extrabold text-espresso-900">
                            {formatRupiah(d.total_revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
