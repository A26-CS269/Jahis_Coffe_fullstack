import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { apiRequest } from '../services/api.js';

const StoreStatusContext = createContext(null);

function buildClientFallbackStatus() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0);
  const totalMinutes = hour * 60 + minute;
  const withinRegular = totalMinutes >= 7 * 60 && totalMinutes < 17 * 60;

  return {
    mode: 'auto',
    effective_status: withinRegular ? 'open' : 'closed',
    is_open: withinRegular,
    is_extended_hours: false,
    within_regular_hours: withinRegular,
    regular_hours_label: '07.00 – 17.00 WIB (Fleksibel saat masa ujian)',
    regular_open_time: '07:00',
    regular_close_time: '17:00',
    title: withinRegular ? 'Sedang Buka' : 'Kafe Sedang Tutup',
    message: withinRegular
      ? 'JahisCoffee sedang buka sesuai jadwal reguler (07.00–17.00 WIB).'
      : 'Jam buka formal JahisCoffee adalah 07.00–17.00 WIB (fleksibel saat masa ujian). Kamu tetap bisa memesan sekarang, namun pesanan akan diproses saat kedai buka kembali.',
    custom_note: '',
    allow_online_order: true,
  };
}

export function StoreStatusProvider({ children }) {
  const [storeStatus, setStoreStatus] = useState(() =>
    buildClientFallbackStatus()
  );
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const refreshStoreStatus = useCallback(async () => {
    try {
      const res = await apiRequest('/store/status');
      if (res.data) {
        setStoreStatus(res.data);
      }
    } catch {
      // Pertahankan status terakhir atau fallback jam lokal bila backend belum aktif
    }
  }, []);

  useEffect(() => {
    refreshStoreStatus();
    const timer = window.setInterval(refreshStoreStatus, 30000);
    return () => window.clearInterval(timer);
  }, [refreshStoreStatus]);

  const changeStoreStatus = useCallback(async ({ mode, custom_note = '' }) => {
    setUpdatingStatus(true);
    try {
      const res = await apiRequest('/store/status', {
        method: 'PATCH',
        body: JSON.stringify({ mode, custom_note }),
      });
      if (res.data) {
        setStoreStatus(res.data);
      }
      return res;
    } finally {
      setUpdatingStatus(false);
    }
  }, []);

  return (
    <StoreStatusContext.Provider
      value={{
        storeStatus,
        updatingStatus,
        refreshStoreStatus,
        changeStoreStatus,
      }}
    >
      {children}
    </StoreStatusContext.Provider>
  );
}

export function useStoreStatus() {
  const ctx = useContext(StoreStatusContext);
  if (!ctx) {
    throw new Error('useStoreStatus harus digunakan di dalam StoreStatusProvider');
  }
  return ctx;
}
