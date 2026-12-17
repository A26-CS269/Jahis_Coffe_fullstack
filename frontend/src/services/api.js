const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function resolveBackendAssetUrl(assetPath) {
  if (!assetPath) return '';
  if (
    assetPath.startsWith('http://') ||
    assetPath.startsWith('https://') ||
    assetPath.startsWith('data:')
  ) {
    return assetPath;
  }
  const cleanApiBase = API_BASE.replace(/\/$/, '');
  if (assetPath.startsWith('/api/uploads/')) {
    const subPath = assetPath.slice('/api'.length);
    return `${cleanApiBase}${subPath}`;
  }
  if (assetPath.startsWith('/uploads/')) {
    return `${cleanApiBase}${assetPath}`;
  }
  return assetPath;
}

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('kopikita_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const firstValidationDetail = payload?.errors?.[0]?.message;
    const errMsg =
      firstValidationDetail && payload?.message === 'Validasi input gagal'
        ? firstValidationDetail
        : payload?.message || 'Terjadi kesalahan saat menghubungi server';
    throw new Error(errMsg);
  }

  return payload;
}

export function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(Number(amount || 0))
    .replace('Rp', 'Rp ');
}

let snapScriptPromise = null;

export function loadMidtransSnap() {
  if (window.snap) {
    return Promise.resolve(window.snap);
  }
  if (snapScriptPromise) {
    return snapScriptPromise;
  }

  snapScriptPromise = new Promise((resolve, reject) => {
    const isProd = import.meta.env.VITE_MIDTRANS_IS_PRODUCTION === 'true';
    const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || '';
    const script = document.createElement('script');
    script.src = isProd
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js';
    if (clientKey) {
      script.setAttribute('data-client-key', clientKey);
    }
    script.async = true;
    script.onload = () => resolve(window.snap);
    script.onerror = () => reject(new Error('Gagal memuat Midtrans Snap'));
    document.body.appendChild(script);
  });

  return snapScriptPromise;
}
