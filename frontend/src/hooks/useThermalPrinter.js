import { useCallback, useEffect, useState } from 'react';
import {
  connectBluetoothPrinter,
  disconnectBluetoothPrinter,
  getPrinterState,
  printReceiptBluetooth,
  printReceiptBrowser57mm,
  subscribePrinterState,
} from '../utils/thermalPrinter.js';

export function useThermalPrinter({ showToast } = {}) {
  const [printerState, setPrinterState] = useState(() => getPrinterState());

  useEffect(() => {
    return subscribePrinterState((next) => {
      setPrinterState(next);
    });
  }, []);

  const connectPrinter = useCallback(async () => {
    try {
      const state = await connectBluetoothPrinter();
      if (showToast) {
        showToast(
          `Printer Bluetooth "${state.deviceName}" (57x30mm) siap digunakan!`
        );
      }
      return state;
    } catch (err) {
      if (showToast) {
        showToast(err.message || 'Gagal menyambungkan printer Bluetooth', 'error');
      }
      throw err;
    }
  }, [showToast]);

  const disconnectPrinter = useCallback(() => {
    disconnectBluetoothPrinter();
    if (showToast) {
      showToast('Koneksi printer Bluetooth diputuskan.', 'info');
    }
  }, [showToast]);

  const printViaBluetooth = useCallback(
    async (order) => {
      if (!order) return false;
      try {
        const res = await printReceiptBluetooth(order);
        if (showToast) {
          showToast(
            `Nota ${order.order_code} langsung dicetak ke ${res.deviceName}!`
          );
        }
        return true;
      } catch (err) {
        if (showToast) {
          showToast(err.message || 'Gagal mencetak via Bluetooth', 'error');
        }
        return false;
      }
    },
    [showToast]
  );

  const printViaSystem57mm = useCallback(
    (order) => {
      if (!order) return;
      try {
        printReceiptBrowser57mm(order);
      } catch (err) {
        if (showToast) {
          showToast(err.message || 'Gagal membuka dialog cetak struk', 'error');
        }
      }
    },
    [showToast]
  );

  return {
    ...printerState,
    connectPrinter,
    disconnectPrinter,
    printViaBluetooth,
    printViaSystem57mm,
  };
}
