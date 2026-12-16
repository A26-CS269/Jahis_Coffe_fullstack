import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Coffee,
  Database,
  MessageCircle,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { openSobatKopiChat } from '../../../services/aiService.js';
import { formatRupiah } from '../../../services/api.js';
import { formatReadableDate } from '../cashierConstants.js';

const HORIZON_OPTIONS = [
  { days: 7, label: '7 Hari' },
  { days: 14, label: '14 Hari' },
  { days: 30, label: '30 Hari' },
];

export default function CashierForecastTab({
  forecastDays,
  setForecastDays,
  forecastData,
  loadingForecast,
  forecastError,
}) {
  const [selectedDate, setSelectedDate] = useState('');

  const ranking = useMemo(
    () => forecastData?.menu_ranking || [],
    [forecastData]
  );

  const dailySummary = useMemo(() => {
    const raw = forecastData?.daily_forecast || [];
    const byDate = new Map();
    for (const row of raw) {
      const existing = byDate.get(row.date) || {
        date: row.date,
        totalQty: 0,
        totalRevenue: 0,
        items: [],
      };
      existing.totalQty += Number(row.predicted_qty || 0);
      existing.totalRevenue += Number(row.predicted_revenue || 0);
      existing.items.push(row);
      byDate.set(row.date, existing);
    }
    return Array.from(byDate.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }, [forecastData]);

  const totalPredictedCups = useMemo(
    () =>
      ranking.reduce((sum, r) => sum + Number(r.total_predicted_qty || 0), 0),
    [ranking]
  );

  const totalPredictedRevenue = useMemo(
    () => Number(forecastData?.total_predicted_revenue || 0),
    [forecastData]
  );

  const avgDailyCups = useMemo(() => {
    const days = forecastData?.forecast_horizon_days || forecastDays || 7;
    return days > 0 ? Math.round(totalPredictedCups / days) : 0;
  }, [forecastData, forecastDays, totalPredictedCups]);

  const activeDayDetail = useMemo(() => {
    if (dailySummary.length === 0) return null;
    if (selectedDate) {
      const found = dailySummary.find((d) => d.date === selectedDate);
      if (found) return found;
    }
    return dailySummary[0];
  }, [dailySummary, selectedDate]);

  const maxDailyTotal = useMemo(
    () => Math.max(1, ...dailySummary.map((d) => d.totalQty)),
    [dailySummary]
  );

  const soldOutHighDemand = useMemo(
    () => ranking.filter((r) => r.is_available === false),
    [ranking]
  );

  return (
    <div className="space-y-5">
      {/* Top Control & AI Barista Shortcut */}
      <div className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-bold text-espresso-900">
              Prediksi Penjualan &amp; Kebutuhan Stok (AI + Database)
            </h2>
            {forecastData?.model_used && (
              <span className="rounded-full bg-amber-cta/20 px-2.5 py-0.5 text-[10px] font-extrabold text-espresso-900">
                {forecastData.model_used}
              </span>
            )}
            {forecastData?.db_synced && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-900">
                <Database className="h-2.5 w-2.5" />
                Sinkron DB Lokal
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-coffee-500">
            Menggabungkan model Machine Learning dengan harga menu, status stok,
            dan riwayat penjualan aktual database PostgreSQL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-cream-100 p-1">
            {HORIZON_OPTIONS.map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => setForecastDays(opt.days)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                  forecastDays === opt.days
                    ? 'bg-espresso-900 text-amber-cta shadow-2xs'
                    : 'text-coffee-700 hover:text-espresso-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              openSobatKopiChat(
                'Bantu analisis persiapan stok menu favorit untuk barista minggu ini'
              )
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-cta px-3.5 py-2 text-xs font-extrabold text-espresso-900 shadow-2xs transition hover:bg-amber-hover"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Tanya Asisten AI
          </button>
        </div>
      </div>

      {/* Peringatan Stok Habis pada Menu Prediksi Tinggi */}
      {soldOutHighDemand.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl bg-amber-50 p-4 text-xs text-amber-950 ring-1 ring-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-extrabold">
              Peringatan Stok Database: Menu Berpermintaan Tinggi Sedang Habis!
            </p>
            <p className="mt-0.5 text-[11px] text-amber-900">
              Menu{' '}
              <strong>
                {soldOutHighDemand.map((m) => m.display_name).join(', ')}
              </strong>{' '}
              diprediksi laris namun saat ini berstatus <strong>Habis</strong>{' '}
              di tab Kelola Menu. Segera siapkan bahan baku agar tidak kehilangan
              potensi omzet.
            </p>
          </div>
        </div>
      )}

      {forecastError && (
        <div className="flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 ring-1 ring-red-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{forecastError}</span>
        </div>
      )}

      {loadingForecast && !forecastData ? (
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl bg-cream-100"
            />
          ))}
        </div>
      ) : forecastData ? (
        <>
          {/* 4 KPI Summary Cards (AI + DB Synced) */}
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="rounded-2xl bg-espresso-900 p-4 text-white shadow-sm">
              <p className="text-[11px] font-bold text-cream-200">
                Estimasi Omzet ({forecastData.forecast_horizon_days} Hari)
              </p>
              <p className="mt-1 font-display text-xl font-bold text-amber-cta sm:text-2xl">
                {formatRupiah(totalPredictedRevenue)}
              </p>
              <p className="mt-1 text-[10px] text-cream-200/80">
                Dihitung dari harga menu di database
              </p>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200">
              <p className="text-[11px] font-bold text-coffee-500">
                Estimasi Volume Cup
              </p>
              <p className="mt-1 text-xl font-extrabold text-espresso-900 sm:text-2xl">
                {totalPredictedCups.toLocaleString('id-ID')} cup
              </p>
              <p className="mt-1 text-[10px] font-semibold text-coffee-500">
                Rata-rata ~{avgDailyCups} cup / hari
              </p>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200">
              <p className="text-[11px] font-bold text-coffee-500">
                Menu Prediksi #1
              </p>
              <p className="mt-1 truncate text-lg font-extrabold text-espresso-900 sm:text-xl">
                {ranking[0]?.display_name || ranking[0]?.menu_name || '-'}
              </p>
              <p className="mt-1 text-[10px] font-semibold text-caramel-600">
                ~{ranking[0]?.total_predicted_qty || 0} cup (
                {formatRupiah(ranking[0]?.predicted_revenue || 0)})
              </p>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200">
              <p className="text-[11px] font-bold text-coffee-500">
                Realisasi DB (30 Hari Terakhir)
              </p>
              <p className="mt-1 text-lg font-extrabold text-espresso-900 sm:text-xl">
                {(
                  forecastData.actual_db_30d?.total_cups_sold || 0
                ).toLocaleString('id-ID')}{' '}
                cup
              </p>
              <p className="mt-1 text-[10px] font-semibold text-emerald-700">
                Aktual: {formatRupiah(forecastData.actual_db_30d?.total_revenue || 0)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            {/* Ranking Performa Menu + Stok & Harga DB */}
            <div className="rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h3 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-espresso-900">
                  <TrendingUp className="h-4 w-4 text-caramel-600" />
                  Ranking Prediksi &amp; Status Stok DB
                </h3>
                <span className="text-[11px] font-bold text-coffee-500">
                  {forecastData.forecast_horizon_days} Hari
                </span>
              </div>

              <ul className="mt-4 space-y-3.5">
                {ranking.map((item, idx) => {
                  const topQty = ranking[0]?.total_predicted_qty || 1;
                  const pct = Math.max(
                    12,
                    Math.round((item.total_predicted_qty / topQty) * 100)
                  );
                  const title = item.display_name || item.menu_name;

                  return (
                    <li key={item.menu_name} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-cream-100 text-[11px] font-extrabold text-espresso-900">
                            {idx + 1}
                          </span>
                          <span className="truncate font-extrabold text-espresso-900">
                            {title}
                          </span>
                          {item.is_available === false ? (
                            <span className="shrink-0 rounded-md bg-red-100 px-1.5 py-0.5 text-[9px] font-extrabold text-red-800">
                              Stok Habis
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              Ready
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 font-extrabold text-caramel-600">
                          {item.total_predicted_qty} cup
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-cream-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-espresso-900 to-caramel-500 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="shrink-0 text-right text-[10px] font-semibold text-coffee-500">
                          {formatRupiah(item.predicted_revenue)}
                        </span>
                      </div>

                      {item.actual_sold_30d > 0 && (
                        <p className="text-[10px] text-coffee-500">
                          Terjual aktual di DB (30 hari):{' '}
                          <strong className="text-espresso-900">
                            {item.actual_sold_30d} cup
                          </strong>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Grafik Tren Harian Interaktif */}
            <div className="space-y-4 rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-cream-200 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-espresso-900">
                  <Calendar className="h-4 w-4 text-caramel-600" />
                  Tren Prediksi Harian (Klik Batang Tanggal)
                </h3>
                {activeDayDetail && (
                  <span className="rounded-full bg-cream-100 px-2.5 py-0.5 text-[11px] font-bold text-espresso-900">
                    {formatReadableDate(activeDayDetail.date)}:{' '}
                    {activeDayDetail.totalQty} cup (
                    {formatRupiah(activeDayDetail.totalRevenue)})
                  </span>
                )}
              </div>

              <div className="no-scrollbar flex items-end gap-2 overflow-x-auto rounded-2xl bg-cream-50 p-4 pt-6 ring-1 ring-cream-200/80">
                {dailySummary.map((day) => {
                  const heightPct = Math.max(
                    18,
                    Math.round((day.totalQty / maxDailyTotal) * 100)
                  );
                  const isSelected = activeDayDetail?.date === day.date;

                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => setSelectedDate(day.date)}
                      className="group flex min-w-[44px] flex-1 cursor-pointer flex-col items-center gap-1.5"
                    >
                      <span
                        className={`text-[10px] font-extrabold ${
                          isSelected ? 'text-espresso-900' : 'text-coffee-500'
                        }`}
                      >
                        {day.totalQty}
                      </span>
                      <div className="flex h-32 w-full items-end justify-center">
                        <div
                          style={{ height: `${heightPct}%` }}
                          className={`w-full max-w-[30px] rounded-t-xl transition-all ${
                            isSelected
                              ? 'bg-amber-cta ring-2 ring-espresso-900'
                              : 'bg-espresso-900/80 group-hover:bg-caramel-600'
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[10px] font-bold ${
                          isSelected
                            ? 'rounded-md bg-espresso-900 px-1.5 py-0.5 text-amber-cta'
                            : 'text-coffee-600'
                        }`}
                      >
                        {day.date.slice(5)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {activeDayDetail && (
                <div className="rounded-2xl bg-cream-50/70 p-3.5 ring-1 ring-cream-200">
                  <p className="mb-2.5 text-xs font-extrabold text-espresso-900">
                    Rincian Estimasi Menu —{' '}
                    {formatReadableDate(activeDayDetail.date)}
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {activeDayDetail.items.map((item) => (
                      <div
                        key={`${activeDayDetail.date}-${item.menu_name}`}
                        className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs ring-1 ring-cream-200"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-bold text-espresso-900">
                          <Coffee className="h-3 w-3 shrink-0 text-caramel-600" />
                          <span className="truncate">
                            {item.display_name || item.menu_name}
                          </span>
                        </span>
                        <span className="shrink-0 font-extrabold text-caramel-600">
                          {item.predicted_qty}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
