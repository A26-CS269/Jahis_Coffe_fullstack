import { useCallback, useEffect, useState } from 'react';
import { fetchSalesForecast } from '../services/aiService.js';

export function useCashierForecast({ activeTab, showToast }) {
  const [forecastDays, setForecastDays] = useState(7);
  const [forecastData, setForecastData] = useState(null);
  const [loadingForecast, setLoadingForecast] = useState(false);
  const [forecastError, setForecastError] = useState('');

  const loadForecast = useCallback(
    async (daysVal = forecastDays) => {
      setLoadingForecast(true);
      setForecastError('');
      try {
        const data = await fetchSalesForecast(daysVal);
        setForecastData(data);
      } catch (err) {
        const msg = err.message || 'Gagal memuat prediksi penjualan AI.';
        setForecastError(msg);
        if (showToast) showToast(msg, 'error');
      } finally {
        setLoadingForecast(false);
      }
    },
    [forecastDays, showToast]
  );

  useEffect(() => {
    if (activeTab === 'forecast') {
      loadForecast(forecastDays);
    }
  }, [activeTab, forecastDays, loadForecast]);

  return {
    forecastDays,
    setForecastDays,
    forecastData,
    loadingForecast,
    forecastError,
    loadForecast,
  };
}
