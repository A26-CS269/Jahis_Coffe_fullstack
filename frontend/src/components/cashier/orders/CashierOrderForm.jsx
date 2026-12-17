import {
  Banknote,
  Bluetooth,
  BluetoothConnected,
  Plus,
  QrCode,
  Search,
  Settings2,
  Sparkles,
} from 'lucide-react';
import { useMemo } from 'react';
import { formatRupiah } from '../../../services/api.js';
import CashierPaymentSelector from './CashierPaymentSelector.jsx';
import CashierPosCartList from './CashierPosCartList.jsx';

export default function CashierOrderForm({
  customerName,
  setCustomerName,
  productSearch,
  setProductSearch,
  productMatches,
  quickProducts = [],
  items,
  notes,
  setNotes,
  paymentMethod,
  setPaymentMethod,
  cashReceivedDigits,
  setCashReceivedDigits,
  creating,
  onAddItem,
  onChangeQuantity,
  onUpdateItemOption,
  onOpenQrisSetup,
  printer,
  onSubmit,
}) {
  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const totalCups = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const cashReceived =
    cashReceivedDigits === '' ? null : Number(cashReceivedDigits);
  const isCashShort =
    paymentMethod === 'cashier' &&
    cashReceived !== null &&
    total > 0 &&
    cashReceived < total;
  const changeAmount =
    paymentMethod === 'cashier' &&
    cashReceived !== null &&
    cashReceived >= total
      ? cashReceived - total
      : 0;

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200 sm:p-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-extrabold text-espresso-900 sm:text-base">
              Input Pesanan Pembeli di Kasir
            </h2>
            <span className="rounded-full bg-amber-cta/20 px-2.5 py-0.5 text-[10px] font-extrabold text-espresso-900">
              POS Kasir
            </span>
          </div>
          <p className="mt-0.5 text-xs text-coffee-500">
            Pembeli cukup sebutkan pesanan ke kasir — dukung bayar{' '}
            <strong>Tunai (Cash)</strong> maupun <strong>Scan QRIS</strong> di
            kasir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {printer?.supported && (
            <button
              type="button"
              disabled={printer.busy}
              onClick={() =>
                printer.connected
                  ? printer.disconnectPrinter()
                  : printer.connectPrinter().catch(() => {})
              }
              title={
                printer.connected
                  ? `Terhubung ke ${printer.deviceName}. Klik untuk putuskan.`
                  : 'Sambungkan mesin printer nota Bluetooth 57x30mm'
              }
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition disabled:opacity-50 ${
                printer.connected
                  ? 'bg-emerald-100 text-emerald-950 ring-1 ring-emerald-300 hover:bg-emerald-200'
                  : 'bg-cream-100 text-espresso-900 hover:bg-cream-200'
              }`}
            >
              {printer.connected ? (
                <>
                  <BluetoothConnected className="h-3.5 w-3.5 text-emerald-700" />
                  <span className="max-w-[140px] truncate">
                    {printer.deviceName} (57mm)
                  </span>
                </>
              ) : (
                <>
                  <Bluetooth className="h-3.5 w-3.5 text-caramel-600" />
                  <span>Printer Bluetooth 57mm</span>
                </>
              )}
            </button>
          )}

          {onOpenQrisSetup && (
            <button
              type="button"
              onClick={onOpenQrisSetup}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-cream-100 px-3 py-1.5 text-[11px] font-bold text-espresso-900 transition hover:bg-cream-200"
            >
              <Settings2 className="h-3.5 w-3.5 text-caramel-600" />
              Atur QRIS Kasir
            </button>
          )}
        </div>
      </div>

      {/* Nama Pembeli & Cari Menu */}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-bold text-coffee-700">
          <span>
            Nama Pembeli <span className="text-red-600">*</span>
          </span>
          <input
            required
            value={customerName}
            onChange={(event) => setCustomerName(event.target.value)}
            maxLength={120}
            placeholder="Contoh: Kak Rina (untuk panggilan)"
            className="w-full rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs font-semibold text-espresso-900 ring-1 ring-cream-200 placeholder:font-normal focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none"
          />
        </label>

        <div className="space-y-1 text-xs font-bold text-coffee-700">
          <span>Cari &amp; Tambah Menu</span>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-coffee-500" />
            <input
              type="text"
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && productMatches.length > 0) {
                  event.preventDefault();
                  onAddItem(productMatches[0].id);
                }
              }}
              placeholder="Ketik nama menu, contoh: aren latte..."
              className="w-full rounded-xl bg-cream-50 py-2.5 pr-3 pl-9 text-xs font-medium text-espresso-900 ring-1 ring-cream-200 focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none"
            />

            {productSearch.trim() && (
              <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-cream-200 bg-white p-1.5 shadow-lg">
                {productMatches.length === 0 ? (
                  <p className="px-3 py-2 text-[11px] font-normal text-coffee-500">
                    Menu tidak ditemukan atau sedang habis.
                  </p>
                ) : (
                  productMatches.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => onAddItem(product.id)}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-cream-100"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-bold text-espresso-900">
                          {product.name}
                        </span>
                        <span className="block text-[10px] font-normal text-coffee-500">
                          {product.category_name}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-extrabold text-caramel-600">
                        + {formatRupiah(product.price)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tombol Pilih Cepat Menu Populer */}
      {quickProducts.length > 0 && (
        <div>
          <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-coffee-500">
            <Sparkles className="h-3 w-3 text-caramel-600" />
            Pilih Cepat Menu Populer:
          </p>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {quickProducts.map((prod) => (
              <button
                key={prod.id}
                type="button"
                onClick={() => onAddItem(prod.id)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-cream-50 px-3 py-1.5 text-[11px] font-bold text-espresso-900 ring-1 ring-cream-200 transition hover:bg-amber-cta/20 hover:ring-amber-cta active:scale-95"
              >
                <Plus className="h-3 w-3 text-caramel-600" />
                <span>{prod.name}</span>
                <span className="text-[10px] font-semibold text-coffee-500">
                  ({formatRupiah(prod.price)})
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Daftar Item POS */}
      <CashierPosCartList
        items={items}
        total={total}
        totalCups={totalCups}
        onChangeQuantity={onChangeQuantity}
        onUpdateItemOption={onUpdateItemOption}
      />

      {/* Metode Pembayaran Tunai vs QRIS */}
      <CashierPaymentSelector
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        total={total}
        cashReceivedDigits={cashReceivedDigits}
        setCashReceivedDigits={setCashReceivedDigits}
        cashReceived={cashReceived}
        isCashShort={isCashShort}
        changeAmount={changeAmount}
      />

      {/* Catatan Tambahan & Submit */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={350}
          placeholder="Catatan tambahan pesanan (contoh: pisah es, extra cup holder...)"
          className="min-w-0 flex-1 rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs font-medium text-espresso-900 ring-1 ring-cream-200 focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none"
        />

        <button
          type="submit"
          disabled={creating || items.length === 0 || isCashShort}
          className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold shadow-xs transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${
            paymentMethod === 'qris'
              ? 'bg-amber-cta text-espresso-900 hover:bg-amber-hover'
              : 'bg-emerald-600 text-white hover:bg-emerald-700'
          }`}
        >
          {paymentMethod === 'qris' ? (
            <>
              <QrCode className="h-4 w-4" />
              {creating
                ? 'Menyiapkan QRIS...'
                : total > 0
                ? `Buat & Tampilkan QRIS • ${formatRupiah(total)}`
                : 'Buat & Tampilkan QRIS'}
            </>
          ) : (
            <>
              <Banknote className="h-4 w-4" />
              {creating
                ? 'Menyimpan...'
                : total > 0
                ? `Terima Tunai & Proses • ${formatRupiah(total)}`
                : 'Simpan Pesanan Tunai'}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
