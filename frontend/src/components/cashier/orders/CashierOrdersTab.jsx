import {
  Bluetooth,
  BluetoothConnected,
  Printer,
  Receipt,
  Search,
  X,
} from 'lucide-react';
import { formatRupiah } from '../../../services/api.js';
import { FILTER_TABS } from '../cashierConstants.js';
import CashierOrderCard from './CashierOrderCard.jsx';
import CashierOrderForm from './CashierOrderForm.jsx';

export default function CashierOrdersTab({
  posFormProps,
  printer,
  lastReadyReceiptOrder,
  onDismissLastReceipt,
  onOpenReceipt,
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
      <CashierOrderForm {...posFormProps} printer={printer} />

      {/* Banner Cetak Cepat Nota 57x30mm Sesaat Setelah Pesanan Dibuat / Diselesaikan */}
      {lastReadyReceiptOrder && (
        <div className="flex flex-col gap-3 rounded-2xl bg-espresso-900 p-4 text-white shadow-md sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-cta text-espresso-900">
              <Receipt className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-xs font-extrabold text-amber-cta">
                  Nota Siap Dicetak ({lastReadyReceiptOrder.order_code})
                </p>
                <span className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cream-100">
                  57x30 mm
                </span>
              </div>
              <p className="mt-0.5 text-xs text-cream-100">
                {lastReadyReceiptOrder.customer_name} •{' '}
                <strong>
                  {formatRupiah(lastReadyReceiptOrder.total_amount)}
                </strong>
                {typeof lastReadyReceiptOrder.change_amount === 'number' &&
                  lastReadyReceiptOrder.change_amount > 0 && (
                    <span>
                      {' '}
                      (Kembalian{' '}
                      {formatRupiah(lastReadyReceiptOrder.change_amount)})
                    </span>
                  )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {printer?.supported && (
              <button
                type="button"
                disabled={printer.busy}
                onClick={() =>
                  printer.printViaBluetooth(lastReadyReceiptOrder)
                }
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-cta px-3.5 py-2 text-xs font-extrabold text-espresso-900 shadow-xs transition hover:bg-amber-hover disabled:opacity-60 sm:flex-initial"
              >
                {printer.connected ? (
                  <BluetoothConnected className="h-3.5 w-3.5" />
                ) : (
                  <Bluetooth className="h-3.5 w-3.5" />
                )}
                {printer.busy ? 'Mencetak...' : 'Print Bluetooth'}
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenReceipt(lastReadyReceiptOrder)}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/25 sm:flex-initial"
            >
              <Printer className="h-3.5 w-3.5 text-amber-cta" />
              Lihat / Cetak Nota
            </button>

            {onDismissLastReceipt && (
              <button
                type="button"
                onClick={onDismissLastReceipt}
                aria-label="Tutup banner cetak cepat"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-cream-200 transition hover:bg-white/20 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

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
              printerConnected={printer?.connected}
              printerBusy={printer?.busy}
              onUpdateStatus={onUpdateStatus}
              onShowQris={onShowQris}
              onOpenReceipt={onOpenReceipt}
              onDirectBluetoothPrint={(target) =>
                printer?.printViaBluetooth(target)
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
