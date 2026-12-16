import { Search, X } from 'lucide-react';
import { FILTER_TABS } from '../cashierConstants.js';
import CashierOrderCard from './CashierOrderCard.jsx';
import CashierOrderForm from './CashierOrderForm.jsx';

export default function CashierOrdersTab({
  posFormProps,
  statusFilter,
  setStatusFilter,
  searchQuery,
  setSearchQuery,
  filteredOrders,
  updatingOrderId,
  onUpdateStatus,
  onShowQris,
}) {
  return (
    <div className="space-y-4">
      <CashierOrderForm {...posFormProps} />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                statusFilter === tab.key
                  ? 'bg-espresso-900 text-white'
                  : 'bg-white text-coffee-700 ring-1 ring-cream-200 hover:bg-cream-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-coffee-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode atau nama pelanggan..."
            className="w-full rounded-xl bg-white py-2 pr-8 pl-8 text-xs text-espresso-900 ring-1 ring-cream-200 placeholder:text-coffee-500/70 focus:ring-2 focus:ring-amber-cta focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-coffee-500 hover:text-espresso-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center text-xs text-coffee-500 ring-1 ring-cream-200">
          Tidak ada pesanan pada filter ini.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredOrders.map((order) => (
            <CashierOrderCard
              key={order.id}
              order={order}
              isUpdating={updatingOrderId === order.id}
              onUpdateStatus={onUpdateStatus}
              onShowQris={onShowQris}
            />
          ))}
        </div>
      )}
    </div>
  );
}
