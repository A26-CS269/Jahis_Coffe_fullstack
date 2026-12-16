import { useCallback, useEffect, useState } from 'react';
import { getTodayJakartaDate } from '../components/cashier/cashierConstants.js';
import { apiRequest } from '../services/api.js';
import { exportRecapToPdf } from '../utils/recapPdf.js';

export function useCashierRecap({ activeTab, showToast }) {
  const [recapDate, setRecapDate] = useState(() => getTodayJakartaDate());
  const [recapMonth, setRecapMonth] = useState(() =>
    getTodayJakartaDate().slice(0, 7)
  );
  const [recapData, setRecapData] = useState(null);
  const [loadingRecap, setLoadingRecap] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const loadRecap = useCallback(
    async (dateVal = recapDate, monthVal = recapMonth) => {
      setLoadingRecap(true);
      try {
        const params = new URLSearchParams({
          date: dateVal,
          month: monthVal,
        });
        const res = await apiRequest(`/orders/recap?${params.toString()}`);
        setRecapData(res.data || null);
      } catch (err) {
        showToast(err.message || 'Gagal memuat rekap penjualan.', 'error');
      } finally {
        setLoadingRecap(false);
      }
    },
    [recapDate, recapMonth, showToast]
  );

  useEffect(() => {
    if (activeTab === 'recap') {
      loadRecap(recapDate, recapMonth);
    }
  }, [activeTab, recapDate, recapMonth, loadRecap]);

  async function handleExportPdf() {
    if (!recapData) {
      showToast('Data rekap belum tersedia.', 'error');
      return;
    }
    setExportingPdf(true);
    try {
      const fileName = await exportRecapToPdf(recapData);
      showToast(`PDF laporan berhasil diunduh: ${fileName}`);
    } catch (err) {
      showToast(err.message || 'Gagal membuat file PDF laporan.', 'error');
    } finally {
      setExportingPdf(false);
    }
  }

  return {
    recapDate,
    setRecapDate,
    recapMonth,
    setRecapMonth,
    recapData,
    loadingRecap,
    exportingPdf,
    loadRecap,
    handleExportPdf,
  };
}
