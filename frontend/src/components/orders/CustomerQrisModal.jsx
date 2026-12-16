import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ImagePlus,
  QrCode,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatRupiah } from '../../services/api.js';
import { compressImageFile } from '../../utils/imageCompressor.js';
import { getResolvedQrisImageUrl } from '../../utils/menuImages.js';
import SampleQrisArtwork from '../cashier/qris/SampleQrisArtwork.jsx';

export default function CustomerQrisModal({
  order,
  qrisConfig,
  onConfirmed,
  onClose,
}) {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [copiedAmount, setCopiedAmount] = useState(false);
  const [proofDataUrl, setProofDataUrl] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const qrisImgSrc = getResolvedQrisImageUrl(qrisConfig);

  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape' && !submitting) onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, submitting]);

  if (!order) return null;

  async function handleCopyNominal() {
    try {
      await navigator.clipboard.writeText(String(order.total_amount));
      setCopiedAmount(true);
      showToast(`Nominal ${order.total_amount} disalin`);
      window.setTimeout(() => setCopiedAmount(false), 2000);
    } catch {
      // Clipboard tidak didukung
    }
  }

  async function handlePickProof(file) {
    if (!file) return;
    setErrorMsg('');
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 1000,
        quality: 0.84,
      });
      setProofDataUrl(compressed);
      setProofFileName(file.name);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal membaca gambar bukti bayar.');
    }
  }

  async function handleConfirmPayment() {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await apiRequest(`/payments/${order.id}/confirm-static`, {
        method: 'POST',
        body: JSON.stringify({
          proof_data_url: proofDataUrl || null,
        }),
      });
      showToast(
        res.message ||
          'Konfirmasi pembayaran QRIS terkirim! Menunggu verifikasi kasir.'
      );
      if (onConfirmed) await onConfirmed();
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengirim konfirmasi pembayaran.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso-950/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="animate-slide-up relative flex max-h-[93dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-cream-50 shadow-2xl ring-1 ring-cream-200 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cream-200 bg-white px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-espresso-900 text-amber-cta">
              <QrCode className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-espresso-900">
                Scan QRIS JahisCoffee
              </h2>
              <p className="text-[11px] text-coffee-500">
                Kode Pesanan: <strong>{order.order_code}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Tutup jendela QRIS"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-cream-100 text-espresso-900 hover:bg-cream-200"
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

          {/* Nominal Tagihan + Tombol Salin */}
          <div className="rounded-2xl bg-espresso-900 p-4 text-white shadow-md">
            <p className="text-[11px] text-cream-200">
              Masukkan nominal sesuai total tagihan berikut saat scan QRIS:
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="font-display text-2xl font-bold text-amber-cta sm:text-3xl">
                {formatRupiah(order.total_amount)}
              </span>
              <button
                type="button"
                onClick={handleCopyNominal}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-white/25"
              >
                {copiedAmount ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-amber-cta" />
                    Salin Nominal
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Gambar QRIS Toko */}
          <div className="rounded-2xl bg-white p-4 text-center shadow-2xs ring-1 ring-cream-200">
            <div className="mb-3 flex items-center justify-between border-b border-cream-100 pb-2">
              <span className="rounded-md bg-espresso-900 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-amber-cta uppercase">
                QRIS • {qrisConfig?.merchant_name || 'JahisCoffee'}
              </span>
              <span className="text-[10px] font-semibold text-coffee-500">
                Semua Bank &amp; E-Wallet
              </span>
            </div>

            {qrisImgSrc ? (
              <div className="space-y-3">
                <div className="mx-auto max-w-[260px] overflow-hidden rounded-2xl bg-white p-2 ring-1 ring-cream-200">
                  <img
                    src={qrisImgSrc}
                    alt="QRIS Pembayaran JahisCoffee"
                    className="max-h-72 w-full rounded-xl object-contain"
                  />
                </div>
                <a
                  href={qrisImgSrc}
                  download={`QRIS-JahisCoffee-${order.order_code}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cream-100 px-3 py-1.5 text-[11px] font-bold text-espresso-900 transition hover:bg-cream-200"
                >
                  <Download className="h-3.5 w-3.5 text-caramel-600" />
                  Simpan Gambar QRIS ke Galeri HP
                </a>
              </div>
            ) : (
              <div className="space-y-2 py-1">
                <SampleQrisArtwork seedText={order.order_code} />
                <p className="text-[11px] text-coffee-500">
                  Scan QRIS JahisCoffee atau tunjukkan kode{' '}
                  <strong>{order.order_code}</strong> di kasir.
                </p>
              </div>
            )}
          </div>

          {/* Lampirkan Screenshot Bukti Bayar (Opsional) */}
          <div className="rounded-2xl bg-white p-3.5 ring-1 ring-cream-200">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handlePickProof(e.target.files?.[0])}
              className="hidden"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-espresso-900">
                  Bukti Transfer / Screenshot (Opsional)
                </p>
                <p className="truncate text-[11px] text-coffee-500">
                  {proofFileName
                    ? `Terlampir: ${proofFileName}`
                    : 'Mempercepat pengecekan oleh kasir'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-cream-100 px-3 py-2 text-[11px] font-bold text-espresso-900 hover:bg-cream-200"
              >
                <ImagePlus className="h-3.5 w-3.5 text-caramel-600" />
                {proofFileName ? 'Ganti' : 'Upload Bukti'}
              </button>
            </div>
          </div>

          {/* Tombol Konfirmasi Sudah Bayar */}
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirmPayment}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-cta py-3.5 text-xs font-extrabold text-espresso-900 shadow-sm transition hover:bg-amber-hover active:scale-[0.99] disabled:opacity-60 sm:text-sm"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting
              ? 'Mengirim Konfirmasi...'
              : order.customer_confirmed_payment
              ? 'Kirim Ulang Konfirmasi Pembayaran'
              : 'Saya Sudah Scan & Bayar QRIS'}
          </button>
        </div>
      </div>
    </div>
  );
}
