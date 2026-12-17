import {
  Bluetooth,
  BluetoothConnected,
  CheckCircle2,
  Printer,
  Receipt,
  Unplug,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import { useToast } from '../../context/ToastContext.jsx';
import { useThermalPrinter } from '../../hooks/useThermalPrinter.js';
import { buildReceiptData } from '../../utils/thermalPrinter.js';

export default function OrderReceiptModal({ order, onClose, roleLabel = '' }) {
  const { showToast } = useToast();
  const printer = useThermalPrinter({ showToast });

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !printer.busy) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, printer.busy]);

  if (!order) return null;

  const receipt = buildReceiptData(order);

  async function handleBluetoothPrint() {
    const ok = await printer.printViaBluetooth(order);
    if (ok) {
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso-950/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={() => {
        if (!printer.busy) onClose();
      }}
    >
      <div
        className="animate-slide-up relative flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-cream-50 shadow-2xl ring-1 ring-cream-200 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-cream-200 bg-white px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-espresso-900 text-amber-cta">
              <Receipt className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-extrabold text-espresso-900">
                  Cetak Nota Transaksi
                </h2>
                <span className="rounded-md bg-amber-cta/25 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-espresso-900">
                  57x30 mm
                </span>
              </div>
              <p className="text-[11px] text-coffee-500">
                {roleLabel ? `${roleLabel} • ` : ''}Kode{' '}
                <strong>{receipt.orderCode}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={printer.busy}
            onClick={onClose}
            aria-label="Tutup jendela cetak nota"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-cream-100 text-espresso-900 transition hover:bg-cream-200 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Status Koneksi Printer Thermal Bluetooth */}
          <div
            className={`flex items-center justify-between gap-2.5 rounded-2xl p-3 ring-1 ${
              printer.connected
                ? 'bg-emerald-50 text-emerald-950 ring-emerald-300'
                : 'bg-white text-espresso-900 ring-cream-200'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                  printer.connected
                    ? 'bg-emerald-600 text-white'
                    : 'bg-cream-100 text-caramel-600'
                }`}
              >
                {printer.connected ? (
                  <BluetoothConnected className="h-4 w-4" />
                ) : (
                  <Bluetooth className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold">
                  {printer.connected
                    ? `Bluetooth Aktif: ${printer.deviceName}`
                    : 'Printer Thermal Bluetooth (57x30 mm)'}
                </p>
                <p className="truncate text-[10px] text-coffee-600">
                  {printer.connected
                    ? 'Siap cetak langsung sekali klik (ESC/POS 32 kolom)'
                    : printer.supported
                    ? 'Klik Print Bluetooth untuk sambung & langsung cetak'
                    : 'Gunakan Chrome untuk Bluetooth langsung atau tombol Print Sistem'}
                </p>
              </div>
            </div>

            {printer.connected ? (
              <button
                type="button"
                disabled={printer.busy}
                onClick={printer.disconnectPrinter}
                title="Putuskan printer Bluetooth"
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-[10px] font-bold text-coffee-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
              >
                <Unplug className="h-3 w-3" />
                Putus
              </button>
            ) : (
              printer.supported && (
                <button
                  type="button"
                  disabled={printer.busy}
                  onClick={() => printer.connectPrinter().catch(() => {})}
                  className="shrink-0 cursor-pointer rounded-xl bg-cream-100 px-2.5 py-1.5 text-[10px] font-extrabold text-espresso-900 hover:bg-cream-200 disabled:opacity-50"
                >
                  Sambungkan
                </button>
              )
            )}
          </div>

          {/* Visualisasi Kertas Thermal Roll 57x30mm */}
          <div className="flex flex-col items-center">
            <p className="mb-2 text-[10px] font-bold tracking-wider text-coffee-500 uppercase">
              Pratinjau Kertas Struk Thermal 57x30 mm
            </p>

            <div className="w-full max-w-[248px] rounded-t-md bg-white px-4 pt-4 pb-5 font-mono text-[11px] leading-[1.38] text-black shadow-md ring-1 ring-stone-300">
              <div className="text-center">
                <p className="text-sm font-black tracking-wide text-black">
                  {receipt.storeName}
                </p>
                <p className="text-[10px] text-stone-700">
                  {receipt.storeTagline}
                </p>
              </div>

              <div className="my-2 border-t border-dashed border-stone-500" />

              <div className="space-y-0.5 text-[10px]">
                <p className="truncate">No   : {receipt.orderCode}</p>
                <p className="truncate">Tgl  : {receipt.dateTime}</p>
                <p className="truncate">Nama : {receipt.customerName}</p>
                <p className="truncate">
                  Bayar: {receipt.paymentMethodLabel} ({receipt.paymentStatusLabel})
                </p>
              </div>

              <div className="my-2 border-t border-dashed border-stone-500" />

              <div className="space-y-1.5">
                {receipt.items.map((item, idx) => (
                  <div key={`${item.name}-${idx}`}>
                    <p className="font-bold break-words text-black">
                      {item.name}
                    </p>
                    <div className="flex items-baseline justify-between gap-2 pl-2 text-[10px]">
                      <span>{item.unitLabel}</span>
                      <span className="font-semibold">{item.subtotalLabel}</span>
                    </div>
                  </div>
                ))}
              </div>

              {receipt.noteSegments.length > 0 && (
                <>
                  <div className="my-2 border-t border-dashed border-stone-500" />
                  <div className="space-y-0.5 text-[10px] break-words">
                    <p className="font-bold">Catatan:</p>
                    {receipt.noteSegments.map((seg, idx) => (
                      <p key={idx}>- {seg}</p>
                    ))}
                  </div>
                </>
              )}

              <div className="my-2 border-t border-dashed border-stone-500" />

              <div className="space-y-0.5">
                <div className="flex items-baseline justify-between gap-2 text-xs font-black text-black">
                  <span>
                    TOTAL ({receipt.totalCups || receipt.items.length} Cup)
                  </span>
                  <span>{receipt.totalLabel}</span>
                </div>

                {receipt.cashReceivedLabel && (
                  <>
                    <div className="flex items-baseline justify-between gap-2 text-[10px]">
                      <span>Tunai</span>
                      <span>{receipt.cashReceivedLabel}</span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 text-[10px]">
                      <span>Kembali</span>
                      <span>{receipt.changeAmountLabel}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="my-2 border-t border-dashed border-stone-500" />

              <div className="text-center text-[10px] text-stone-800">
                <p>Terima kasih sudah ngopi</p>
                <p>di JahisCoffee!</p>
              </div>
            </div>
            {/* Efek Gerigi Sobekan Kertas Thermal */}
            <div
              aria-hidden="true"
              className="h-2 w-full max-w-[248px] bg-[radial-gradient(circle_at_6px_8px,transparent_5px,#ffffff_5.5px)] bg-[length:12px_8px] drop-shadow-xs"
            />
          </div>

          {/* Tombol Aksi Cetak */}
          <div className="space-y-2 pt-1">
            {printer.supported ? (
              <button
                type="button"
                disabled={printer.busy}
                onClick={handleBluetoothPrint}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-cta px-4 py-3.5 text-xs font-extrabold text-espresso-900 shadow-sm transition hover:bg-amber-hover active:scale-[0.99] disabled:opacity-60 sm:text-sm"
              >
                <Bluetooth className="h-4 w-4" />
                {printer.busy
                  ? 'Mengirim ke Printer Bluetooth...'
                  : printer.connected
                  ? `Langsung Print ke ${printer.deviceName}`
                  : 'Print Langsung via Bluetooth (57x30 mm)'}
              </button>
            ) : null}

            <button
              type="button"
              disabled={printer.busy}
              onClick={() => printer.printViaSystem57mm(order)}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold transition active:scale-[0.99] disabled:opacity-60 ${
                printer.supported
                  ? 'bg-espresso-900 text-white hover:bg-coffee-700'
                  : 'bg-amber-cta py-3.5 text-espresso-900 shadow-sm hover:bg-amber-hover sm:text-sm'
              }`}
            >
              <Printer className="h-4 w-4" />
              Cetak via Driver Sistem / Simpan PDF (57 mm)
            </button>

            <p className="flex items-center justify-center gap-1 pt-0.5 text-center text-[10px] text-coffee-500">
              <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
              Ukuran kertas otomatis dikunci ke roll thermal 57x30 mm (32 kolom).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
