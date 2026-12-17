import {
  BluetoothConnected,
  CheckCircle2,
  Clock,
  Coffee,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { formatRupiah } from '../../services/api.js';
import {
  PROGRESS_STEPS,
  STATUS_LABELS,
  formatOrderDateTime,
} from './orderStatusConfig.js';

export default function CustomerOrderCard({
  order,
  qrisMode = 'static',
  isSyncing,
  printerConnected = false,
  printerBusy = false,
  onPayQris,
  onFallbackSync,
  onOpenReceipt,
  onDirectBluetoothPrint,
}) {
  const badge = STATUS_LABELS[order.status] || {
    label: order.status,
    color: 'bg-cream-100 text-coffee-900',
    step: 0,
  };
  const isPendingQris =
    order.payment_method === 'qris' && order.status === 'pending_payment';
  const isWaitingCashierVerify =
    isPendingQris && Boolean(order.customer_confirmed_payment);
  const isReady = order.status === 'ready';
  const isPreparing = order.status === 'preparing';
  const canPrintReceipt =
    order.status !== 'cancelled' &&
    (['preparing', 'ready', 'completed'].includes(order.status) ||
      order.payment_status === 'settlement' ||
      Boolean(order.customer_confirmed_payment));

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl bg-white p-5 shadow-2xs ring-1 transition ${
        isReady ? 'shadow-md ring-2 ring-emerald-500' : 'ring-cream-200'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-extrabold text-espresso-900">
              {order.order_code}
            </p>
            <p className="mt-0.5 text-[11px] text-coffee-500">
              {order.customer_name} • Ambil Mandiri •{' '}
              {formatOrderDateTime(order.created_at)}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
              isWaitingCashierVerify
                ? 'bg-sky-100 text-sky-900'
                : badge.color
            }`}
          >
            {isWaitingCashierVerify ? 'Dicek Kasir' : badge.label}
          </span>
        </div>

        {isWaitingCashierVerify && (
          <div className="mt-3.5 flex items-start gap-2.5 rounded-xl bg-sky-50 p-3 text-sky-950 ring-1 ring-sky-200">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <div>
              <p className="text-xs font-extrabold">
                Konfirmasi Pembayaran Terkirim ke Kasir
              </p>
              <p className="mt-0.5 text-[11px] text-sky-800">
                Kasir sedang mengecek pembayaran QRIS kamu. Setelah dikonfirmasi,
                pesanan otomatis masuk antrean barista.
              </p>
            </div>
          </div>
        )}

        {isReady && (
          <div className="mt-3.5 flex items-start gap-2.5 rounded-xl bg-emerald-50 p-3 text-emerald-950 ring-1 ring-emerald-300">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <p className="text-xs font-extrabold">
                Kopi Kamu Sudah Jadi! Tinggal Ambil
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-800">
                Silakan menuju counter bar JahisCoffee dan tunjukkan kode{' '}
                <strong>{order.order_code}</strong>.
              </p>
            </div>
          </div>
        )}

        {isPreparing && (
          <div className="mt-3.5 flex items-start gap-2.5 rounded-xl bg-blue-50 p-3 text-blue-950 ring-1 ring-blue-200">
            <Coffee className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <div>
              <p className="text-xs font-extrabold">
                Kopi Belum Jadi — Sedang Dibuat Barista
              </p>
              <p className="mt-0.5 text-[11px] text-blue-800">
                Mohon tunggu sebentar ya, status akan otomatis berubah saat
                sudah siap diambil.
              </p>
            </div>
          </div>
        )}

        {badge.step >= 0 && (
          <div className="mt-4 grid grid-cols-4 gap-1.5">
            {PROGRESS_STEPS.map((label, idx) => {
              const active = idx <= badge.step;
              return (
                <div key={label} className="space-y-1">
                  <div
                    className={`h-1.5 rounded-full transition ${
                      isReady && idx === 2
                        ? 'bg-emerald-500'
                        : active
                        ? 'bg-amber-cta'
                        : 'bg-cream-200'
                    }`}
                  />
                  <p
                    className={`text-center text-[10px] font-bold ${
                      isReady && idx === 2
                        ? 'text-emerald-700'
                        : active
                        ? 'text-espresso-900'
                        : 'text-coffee-500/70'
                    }`}
                  >
                    {label}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        <ul className="mt-4 space-y-1.5 border-t border-cream-100 pt-3 text-xs text-coffee-700">
          {(order.items || []).map((item, idx) => (
            <li key={item.id || idx} className="flex justify-between gap-2">
              <span>
                <strong className="text-espresso-900">{item.quantity}x</strong>{' '}
                {item.product_name}
              </span>
              <span className="font-semibold text-espresso-900">
                {formatRupiah(item.subtotal)}
              </span>
            </li>
          ))}
        </ul>

        {order.notes && (
          <p className="mt-3 rounded-xl bg-cream-50 px-3 py-2 text-[11px] text-coffee-700 ring-1 ring-cream-200/70">
            <span className="font-bold text-espresso-900">Catatan:</span>{' '}
            {order.notes}
          </p>
        )}
      </div>

      <div className="mt-4 border-t border-cream-100 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-coffee-500">
            Total ({order.payment_method === 'qris' ? 'QRIS' : 'Tunai di Kasir'})
          </span>
          <span className="text-base font-extrabold text-espresso-900">
            {formatRupiah(order.total_amount)}
          </span>
        </div>

        {isPendingQris && (
          <div
            className={`mt-3 grid gap-2 ${
              qrisMode === 'midtrans' ? 'grid-cols-2' : 'grid-cols-1'
            }`}
          >
            <button
              type="button"
              onClick={() => onPayQris(order)}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-cta px-3 py-2.5 text-xs font-extrabold text-espresso-900 hover:bg-amber-hover"
            >
              <QrCode className="h-3.5 w-3.5" />
              {isWaitingCashierVerify ? 'Lihat QRIS / Bukti Bayar' : 'Bayar QRIS'}
            </button>

            {qrisMode === 'midtrans' && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => onFallbackSync(order.id)}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-cream-100 px-3 py-2.5 text-xs font-bold text-espresso-900 hover:bg-cream-200 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                />
                Cek Status
              </button>
            )}
          </div>
        )}

        {order.payment_method === 'qris' &&
          order.payment_status === 'settlement' && (
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Pembayaran QRIS terverifikasi
            </div>
          )}

        {order.payment_method === 'cashier' && order.status !== 'cancelled' && (
          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-coffee-700">
            <Clock className="h-3.5 w-3.5 text-caramel-600" />
            Dipesan &amp; dibayar tunai melalui kasir
          </div>
        )}

        {canPrintReceipt && onOpenReceipt && (
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              disabled={printerBusy}
              onClick={() =>
                printerConnected && onDirectBluetoothPrint
                  ? onDirectBluetoothPrint(order)
                  : onOpenReceipt(order)
              }
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-espresso-900 px-3 py-2.5 text-xs font-extrabold text-amber-cta shadow-2xs transition hover:bg-coffee-700 active:scale-[0.99] disabled:opacity-60"
            >
              {printerConnected ? (
                <BluetoothConnected className="h-3.5 w-3.5" />
              ) : (
                <Printer className="h-3.5 w-3.5" />
              )}
              {printerConnected
                ? 'Langsung Print Nota (57x30mm)'
                : 'Cetak Nota Transaksi'}
            </button>

            {printerConnected && (
              <button
                type="button"
                onClick={() => onOpenReceipt(order)}
                title="Lihat pratinjau struk 57x30mm"
                aria-label="Lihat pratinjau struk"
                className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-cream-100 px-3 py-2.5 text-xs font-bold text-espresso-900 ring-1 ring-cream-200 transition hover:bg-cream-200"
              >
                <Receipt className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
