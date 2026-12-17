import {
  BluetoothConnected,
  CheckCircle2,
  Image as ImageIcon,
  Printer,
  QrCode,
  Receipt,
} from 'lucide-react';
import { formatRupiah } from '../../../services/api.js';
import { STATUS_CONFIG } from '../cashierConstants.js';

export default function CashierOrderCard({
  order,
  isUpdating,
  printerConnected = false,
  printerBusy = false,
  onUpdateStatus,
  onShowQris,
  onOpenReceipt,
  onDirectBluetoothPrint,
}) {
  const cfg = STATUS_CONFIG[order.status] || {
    label: order.status,
    badge: 'bg-cream-100 text-espresso-900',
  };
  const canCancel = ['pending_payment', 'preparing', 'ready'].includes(
    order.status
  );
  const isPendingQris =
    order.payment_method === 'qris' && order.status === 'pending_payment';
  const hasCustomerConfirmation =
    isPendingQris && Boolean(order.customer_confirmed_payment);
  const canPrintReceipt = order.status !== 'cancelled';

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl bg-white p-4 shadow-2xs ring-1 ${
        hasCustomerConfirmation ? 'ring-2 ring-sky-400' : 'ring-cream-200'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold text-espresso-900">
              {order.order_code} • Ambil Mandiri
            </p>
            <p className="text-[11px] text-coffee-500">
              {order.customer_name} •{' '}
              {order.payment_method === 'qris' ? 'QRIS' : 'Tunai Kasir'}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              hasCustomerConfirmation
                ? 'bg-sky-100 text-sky-900'
                : cfg.badge
            }`}
          >
            {hasCustomerConfirmation ? 'Cek Bayar QRIS' : cfg.label}
          </span>
        </div>

        {hasCustomerConfirmation && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-sky-50 px-3 py-2 text-[11px] font-semibold text-sky-950 ring-1 ring-sky-200">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-600" />
              Pembeli konfirmasi sudah bayar QRIS
            </span>
            {order.payment_proof_url && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-sky-800 ring-1 ring-sky-200">
                <ImageIcon className="h-2.5 w-2.5" />
                Bukti
              </span>
            )}
          </div>
        )}

        <ul className="mt-3 space-y-1 border-t border-cream-100 pt-2.5 text-xs text-coffee-700">
          {(order.items || []).map((item, idx) => (
            <li key={item.id || idx}>
              <strong className="text-espresso-900">{item.quantity}x</strong>{' '}
              {item.product_name}
            </li>
          ))}
        </ul>

        {order.notes && (
          <p className="mt-2.5 rounded-xl bg-amber-cta/10 px-3 py-2 text-[11px] font-medium text-espresso-900 ring-1 ring-amber-cta/30">
            Catatan: {order.notes}
          </p>
        )}
      </div>

      <div className="mt-4 border-t border-cream-100 pt-3">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] text-coffee-500">Total</span>
          <span className="text-sm font-extrabold text-espresso-900">
            {formatRupiah(order.total_amount)}
          </span>
        </div>

        <div className="space-y-2">
          {isPendingQris && (
            <button
              type="button"
              onClick={() => onShowQris(order)}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-espresso-900 px-3 py-2 text-xs font-extrabold text-amber-cta transition hover:bg-coffee-700"
            >
              <QrCode className="h-3.5 w-3.5" />
              {order.payment_proof_url
                ? 'Lihat Bukti Bayar & QRIS'
                : 'Tampilkan QRIS untuk Pembeli'}
            </button>
          )}

          <div className="flex items-center gap-2">
            {cfg.next && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onUpdateStatus(order.id, cfg.next)}
                className="flex-1 cursor-pointer rounded-xl bg-amber-cta px-3 py-2 text-xs font-extrabold text-espresso-900 transition hover:bg-amber-hover disabled:opacity-60"
              >
                {isUpdating
                  ? 'Menyimpan...'
                  : isPendingQris
                  ? 'Konfirmasi Lunas'
                  : cfg.nextLabel}
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onUpdateStatus(order.id, 'cancelled')}
                className="cursor-pointer rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700 ring-1 ring-red-200 transition hover:bg-red-100 disabled:opacity-60"
              >
                Batalkan
              </button>
            )}
          </div>

          {canPrintReceipt && onOpenReceipt && (
            <div className="flex items-center gap-1.5 pt-0.5">
              <button
                type="button"
                disabled={printerBusy}
                onClick={() =>
                  printerConnected && onDirectBluetoothPrint
                    ? onDirectBluetoothPrint(order)
                    : onOpenReceipt(order)
                }
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-cream-100 px-3 py-2 text-[11px] font-extrabold text-espresso-900 ring-1 ring-cream-200 transition hover:bg-amber-cta/25 hover:ring-amber-cta active:scale-[0.99] disabled:opacity-60"
              >
                {printerConnected ? (
                  <BluetoothConnected className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <Printer className="h-3.5 w-3.5 text-caramel-600" />
                )}
                {printerConnected
                  ? 'Langsung Print Nota (57mm)'
                  : 'Cetak Nota (57x30mm)'}
              </button>

              {printerConnected && (
                <button
                  type="button"
                  onClick={() => onOpenReceipt(order)}
                  title="Lihat pratinjau struk"
                  aria-label="Lihat pratinjau struk"
                  className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-white px-2.5 py-2 text-xs font-bold text-coffee-700 ring-1 ring-cream-200 transition hover:bg-cream-100"
                >
                  <Receipt className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
