import {
  BarChart3,
  ClipboardList,
  Coffee,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { formatRupiah } from '../../services/api.js';

const TABS = [
  { key: 'orders', label: 'Antrean', icon: ClipboardList },
  { key: 'menu', label: 'Kelola Menu', icon: Coffee },
  { key: 'recap', label: 'Rekap Penjualan', icon: BarChart3 },
  { key: 'forecast', label: 'Prediksi AI', icon: Sparkles },
];

export default function CashierHeader({
  isCashierOnly,
  activeTab,
  onChangeTab,
  onRefresh,
  isRefreshing,
  stats,
}) {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-espresso-900 text-amber-cta">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-wider text-caramel-600 uppercase">
              Operasional Harian
            </p>
            <h1 className="font-display text-2xl font-bold text-espresso-900">
              {isCashierOnly ? 'Panel Kasir' : 'Panel Kasir & Barista'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-white p-1 ring-1 ring-cream-200">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => onChangeTab(key)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === key
                    ? 'bg-espresso-900 text-white'
                    : 'text-coffee-700 hover:bg-cream-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-espresso-900 ring-1 ring-cream-200 hover:bg-cream-100"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200">
          <p className="text-[11px] font-bold text-coffee-500">Pesanan Aktif</p>
          <p className="mt-1 text-2xl font-extrabold text-espresso-900">
            {stats.active}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200">
          <p className="text-[11px] font-bold text-coffee-500">Menunggu Bayar</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">
            {stats.pendingPay}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200">
          <p className="text-[11px] font-bold text-coffee-500">Siap Disajikan</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">
            {stats.readyCount}
          </p>
        </div>
        <div className="rounded-2xl bg-espresso-900 p-4 text-white shadow-sm">
          <p className="text-[11px] font-bold text-cream-200">
            Omzet Antrean Valid
          </p>
          <p className="mt-1 text-xl font-extrabold text-amber-cta sm:text-2xl">
            {formatRupiah(stats.revenue)}
          </p>
        </div>
      </div>
    </>
  );
}
