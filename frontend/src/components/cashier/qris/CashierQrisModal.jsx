import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  ImagePlus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  apiRequest,
  formatRupiah,
  loadMidtransSnap,
  resolveBackendAssetUrl,
} from '../../../services/api.js';
import { compressImageFile } from '../../../utils/imageCompressor.js';
import { getResolvedQrisImageUrl } from '../../../utils/menuImages.js';
import SampleQrisArtwork from './SampleQrisArtwork.jsx';

export default function CashierQrisModal({
  order,
  qrisConfig,
  onQrisConfigChange,
  onConfirmPaid,
  onOrderSynced,
  onClose,
  showToast,
}) {
  const fileInputRef = useRef(null);
  const [confirming, setConfirming] = useState(false);
  const [syncingMidtrans, setSyncingMidtrans] = useState(false);
  const [openingSnap, setOpeningSnap] = useState(false);
  const [uploadingQris, setUploadingQris] = useState(false);
  const [switchingMode, setSwitchingMode] = useState(false);
  const [snapToken, setSnapToken] = useState(order?.snap_token || '');
  const [errorMsg, setErrorMsg] = useState('');

  const isSetupOnly = !order;
  const staticQrisSrc = getResolvedQrisImageUrl(qrisConfig);
  const hasServerUploadedQris = Boolean(qrisConfig?.has_uploaded_qris);
  const midtransReady = Boolean(qrisConfig?.midtrans_configured);
  const effectiveMode = qrisConfig?.effective_mode || 'static';
  const proofImgSrc = order?.payment_proof_url
    ? resolveBackendAssetUrl(order.payment_proof_url)
    : '';

  const handleSyncMidtrans = useCallback(
    async ({ silent = false } = {}) => {
      if (!order?.id || !midtransReady) return;
      if (!silent) setSyncingMidtrans(true);
      try {
        const res = await apiRequest(`/payments/${order.id}/sync`, {
          method: 'POST',
        });
        if (
          res.data?.payment_status === 'settlement' ||
          res.data?.order_status === 'preparing'
        ) {
          if (showToast) {
            showToast(
              `Pembayaran QRIS ${order.order_code} terverifikasi otomatis!`
            );
          }
          if (onOrderSynced) await onOrderSynced();
          onClose();
          return;
        }
        if (!silent && showToast) {
          showToast(
            res.message || 'Menunggu pembeli menyelesaikan scan QRIS.',
            'info'
          );
        }
      } catch (err) {
        if (!silent) {
          setErrorMsg(err.message || 'Gagal mengecek status ke Midtrans.');
        }
      } finally {
        if (!silent) setSyncingMidtrans(false);
      }
    },
    [order, midtransReady, showToast, onOrderSynced, onClose]
  );

  useEffect(() => {
    if (!order?.id || !midtransReady || !snapToken) return undefined;
    const timer = window.setInterval(() => {
      handleSyncMidtrans({ silent: true });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [order?.id, midtransReady, snapToken, handleSyncMidtrans]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape' && !confirming && !uploadingQris) {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, confirming, uploadingQris]);

  async function handleOpenMidtransSnap() {
    if (!order?.id) return;
    setOpeningSnap(true);
    setErrorMsg('');
    try {
      let token = snapToken;
      let redirectUrl = order.snap_redirect_url;

      if (!token) {
        const res = await apiRequest('/payments/snap', {
          method: 'POST',
          body: JSON.stringify({ order_id: order.id }),
        });
        token = res.data?.snap_token || '';
        redirectUrl = res.data?.redirect_url || '';
        setSnapToken(token);
      }

      const snap = await loadMidtransSnap();
      if (snap && token) {
        snap.pay(token, {
          onSuccess: async () => {
            await handleSyncMidtrans({ silent: true });
            if (onOrderSynced) await onOrderSynced();
            if (showToast) {
              showToast(
                'Pembayaran QRIS otomatis berhasil! Pesanan masuk barista.'
              );
            }
            onClose();
          },
          onPending: () => handleSyncMidtrans({ silent: true }),
          onClose: () => handleSyncMidtrans({ silent: true }),
        });
      } else if (redirectUrl) {
        window.open(redirectUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat QRIS Midtrans Snap.');
    } finally {
      setOpeningSnap(false);
    }
  }

  async function handleUploadQrisFile(file) {
    if (!file) return;
    setUploadingQris(true);
    setErrorMsg('');
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 1100,
        quality: 0.88,
        fillWhite: true,
      });
      const res = await apiRequest('/payments/qris-image', {
        method: 'POST',
        body: JSON.stringify({
          data_url: compressed,
          merchant_name: 'JahisCoffee',
        }),
      });
      if (onQrisConfigChange) onQrisConfigChange(res.data);
      if (showToast) {
        showToast(
          'Foto QRIS biasa berhasil dipasang untuk Kasir & Pelanggan!'
        );
      }
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengunggah gambar QRIS.');
    } finally {
      setUploadingQris(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleRemoveQrisImage() {
    setUploadingQris(true);
    setErrorMsg('');
    try {
      const res = await apiRequest('/payments/qris-image', {
        method: 'DELETE',
      });
      if (onQrisConfigChange) onQrisConfigChange(res.data);
      if (showToast) showToast('Gambar unggahan QRIS direset.');
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mereset gambar QRIS.');
    } finally {
      setUploadingQris(false);
    }
  }

  async function handleSwitchQrisMode(nextMode) {
    setSwitchingMode(true);
    setErrorMsg('');
    try {
      const res = await apiRequest('/payments/qris-mode', {
        method: 'PATCH',
        body: JSON.stringify({ mode: nextMode }),
      });
      if (onQrisConfigChange) onQrisConfigChange(res.data);
      if (showToast) showToast(res.message || 'Mode QRIS diperbarui.');
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengubah mode QRIS.');
    } finally {
      setSwitchingMode(false);
    }
  }

  async function handleManualConfirmPaid() {
    if (!order?.id || !onConfirmPaid) return;
    setConfirming(true);
    setErrorMsg('');
    try {
      await onConfirmPaid(order.id);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengonfirmasi pembayaran QRIS.');
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso-950/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={() => {
        if (!confirming && !uploadingQris) onClose();
      }}
    >
      <div
        className="animate-slide-up relative flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-cream-50 shadow-2xl ring-1 ring-cream-200 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-cream-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-espresso-900 text-amber-cta">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-espresso-900 sm:text-lg">
                {isSetupOnly
                  ? 'Pengaturan QRIS Toko'
                  : 'Scan QRIS Pembayaran'}
              </h2>
              <p className="text-[11px] text-coffee-500">
                {isSetupOnly
                  ? 'Pasang foto QRIS biasa untuk demo/operasional, atau aktifkan Midtrans nanti'
                  : 'Arahkan layar ini ke pembeli untuk scan menggunakan m-banking / e-wallet'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={confirming || uploadingQris}
            onClick={onClose}
            aria-label="Tutup modal QRIS"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-cream-100 text-espresso-900 hover:bg-cream-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Sakelar Mode QRIS (Muncul di Mode Pengaturan) */}
          {isSetupOnly && (
            <div className="space-y-2 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-cream-200">
              <p className="text-xs font-extrabold text-espresso-900">
                Mode Sistem QRIS Saat Ini
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={switchingMode}
                  onClick={() => handleSwitchQrisMode('static')}
                  className={`cursor-pointer rounded-xl p-3 text-left ring-1 transition ${
                    effectiveMode === 'static'
                      ? 'bg-amber-cta/20 ring-2 ring-amber-cta'
                      : 'bg-cream-50 ring-cream-200 hover:bg-cream-100'
                  }`}
                >
                  <p className="text-xs font-extrabold text-espresso-900">
                    Foto QRIS Biasa (Aktif)
                  </p>
                  <p className="mt-0.5 text-[10px] leading-snug text-coffee-600">
                    Tampilkan foto gambar QRIS toko di Pelanggan &amp; Kasir
                    (cocok untuk demo sementara).
                  </p>
                </button>

                <button
                  type="button"
                  disabled={switchingMode || !midtransReady}
                  onClick={() => handleSwitchQrisMode('auto')}
                  className={`rounded-xl p-3 text-left ring-1 transition ${
                    !midtransReady
                      ? 'cursor-not-allowed bg-cream-50/60 opacity-65 ring-cream-200'
                      : effectiveMode === 'midtrans'
                      ? 'cursor-pointer bg-emerald-50 ring-2 ring-emerald-500'
                      : 'cursor-pointer bg-cream-50 ring-cream-200 hover:bg-cream-100'
                  }`}
                >
                  <p className="text-xs font-extrabold text-espresso-900">
                    QRIS Otomatis Midtrans
                  </p>
                  <p className="mt-0.5 text-[10px] leading-snug text-coffee-600">
                    {midtransReady
                      ? 'Klik untuk beralih ke verifikasi otomatis Midtrans.'
                      : 'Siap dipakai nanti begitu Server Key Midtrans diisi di .env.'}
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Nominal Tagihan Besar untuk Pembeli */}
          {order && (
            <div className="rounded-2xl bg-espresso-900 p-4 text-white shadow-md">
              <div className="flex items-center justify-between text-xs text-cream-200">
                <span>
                  Pembeli:{' '}
                  <strong className="text-white">{order.customer_name}</strong>
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-cta">
                  {order.order_code}
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between border-t border-white/10 pt-2.5">
                <span className="text-xs font-semibold text-cream-100">
                  Total Bayar QRIS
                </span>
                <span className="font-display text-2xl font-bold text-amber-cta sm:text-3xl">
                  {formatRupiah(order.total_amount)}
                </span>
              </div>

              {(order.items || []).length > 0 && (
                <p className="mt-1.5 truncate text-[11px] text-cream-200/85">
                  {order.items
                    .map((i) => `${i.quantity}x ${i.product_name}`)
                    .join(', ')}
                </p>
              )}
            </div>
          )}

          {/* Bukti Screenshot Pembeli (Bila Pelanggan Mengunggah dari HP) */}
          {proofImgSrc && (
            <div className="rounded-2xl bg-sky-50 p-3.5 ring-1 ring-sky-200">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-950">
                  <ImageIcon className="h-4 w-4 text-sky-700" />
                  Bukti Pembayaran dari Pelanggan
                </span>
                <a
                  href={proofImgSrc}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-bold text-sky-800 hover:underline"
                >
                  Buka Ukuran Penuh
                </a>
              </div>
              <img
                src={proofImgSrc}
                alt="Bukti pembayaran QRIS pelanggan"
                className="mx-auto max-h-56 rounded-xl bg-white object-contain ring-1 ring-sky-200"
              />
            </div>
          )}

          {/* Gambar QRIS Toko */}
          <div className="rounded-2xl bg-white p-4 text-center shadow-2xs ring-1 ring-cream-200">
            <div className="mb-3 flex items-center justify-between border-b border-cream-100 pb-2.5">
              <div className="text-left">
                <span className="inline-flex items-center gap-1 rounded-md bg-espresso-900 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-amber-cta uppercase">
                  QRIS
                </span>
                <p className="mt-1 text-xs font-extrabold text-espresso-900">
                  {qrisConfig?.merchant_name || 'JAHIS COFFEE'}
                </p>
              </div>
              <span className="text-[10px] font-bold text-coffee-500">
                GoPay • OVO • DANA • BCA • Mandiri • BRI
              </span>
            </div>

            {staticQrisSrc ? (
              <div className="mx-auto max-w-[270px] overflow-hidden rounded-2xl bg-white p-2 ring-1 ring-cream-200">
                <img
                  src={staticQrisSrc}
                  alt="QRIS Resmi JahisCoffee"
                  className="max-h-72 w-full rounded-xl object-contain"
                />
              </div>
            ) : (
              <div className="space-y-2.5 py-2">
                <SampleQrisArtwork
                  seedText={order?.order_code || 'JAHISCOFFEE'}
                />
                <div className="mx-auto max-w-xs rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-snug text-amber-950 ring-1 ring-amber-200">
                  <strong>Belum ada foto QRIS asli toko.</strong> Klik tombol{' '}
                  <strong>Upload Foto QRIS Toko</strong> di bawah (atau simpan
                  file sebagai <code>frontend/public/images/qris-toko.jpg</code>).
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleUploadQrisFile(e.target.files?.[0])}
              className="hidden"
            />
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 border-t border-cream-100 pt-3">
              <button
                type="button"
                disabled={uploadingQris}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-cream-100 px-3 py-1.5 text-[11px] font-bold text-espresso-900 transition hover:bg-cream-200 disabled:opacity-50"
              >
                <ImagePlus className="h-3.5 w-3.5 text-caramel-600" />
                {uploadingQris
                  ? 'Mengunggah...'
                  : staticQrisSrc
                  ? 'Ganti Foto QRIS Toko'
                  : 'Upload Foto QRIS Toko'}
              </button>

              {hasServerUploadedQris && (
                <button
                  type="button"
                  disabled={uploadingQris}
                  onClick={handleRemoveQrisImage}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  <Trash2 className="h-3 w-3" />
                  Hapus Unggahan
                </button>
              )}
            </div>
          </div>

          {order && midtransReady && effectiveMode === 'midtrans' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-cta/15 p-3.5 ring-1 ring-amber-cta">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 shrink-0 text-caramel-600" />
                <div className="text-left">
                  <p className="text-xs font-extrabold text-espresso-900">
                    QRIS Dinamis Midtrans Aktif
                  </p>
                  <p className="text-[10px] text-coffee-700">
                    Nominal otomatis terkunci &amp; verifikasi lunas real-time
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={openingSnap}
                  onClick={handleOpenMidtransSnap}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-espresso-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-coffee-700 disabled:opacity-50"
                >
                  <ExternalLink className="h-3 w-3 text-amber-cta" />
                  {openingSnap ? 'Membuka...' : 'Popup Midtrans'}
                </button>
                <button
                  type="button"
                  disabled={syncingMidtrans}
                  onClick={() => handleSyncMidtrans({ silent: false })}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-bold text-espresso-900 ring-1 ring-cream-200 hover:bg-cream-100 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${syncingMidtrans ? 'animate-spin' : ''}`}
                  />
                  Cek
                </button>
              </div>
            </div>
          )}

          {order ? (
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={confirming}
                onClick={handleManualConfirmPaid}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60 sm:text-sm"
              >
                <CheckCircle2 className="h-4 w-4" />
                {confirming
                  ? 'Memproses ke Antrean...'
                  : 'Pembayaran QRIS Diterima • Proses ke Barista'}
              </button>

              <button
                type="button"
                disabled={confirming}
                onClick={onClose}
                className="w-full cursor-pointer rounded-xl bg-white py-2.5 text-xs font-bold text-coffee-700 ring-1 ring-cream-200 transition hover:bg-cream-100"
              >
                Tutup Sementara (Simpan di Menunggu Bayar)
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-xl bg-cream-100 px-3.5 py-2.5 text-[11px] text-coffee-700">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="h-4 w-4 text-caramel-600" />
                Gambar QRIS ini tampil di halaman Pelanggan maupun Kasir.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg bg-espresso-900 px-3 py-1.5 text-xs font-bold text-white"
              >
                Selesai
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
