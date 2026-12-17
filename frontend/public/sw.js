const STATIC_CACHE = 'jahiscoffee-static-v3';
const OFFLINE_URL = '/offline.html';

const PRECACHE_ASSETS = [
  '/',
  '/offline.html',
  '/manifest.webmanifest',
  '/images/jahis-logo-mark.png',
  '/images/jahis-logo-full.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

function isFinancialOrApiRequest(url) {
  if (url.pathname.startsWith('/api/uploads/')) {
    return false;
  }
  return (
    url.pathname.startsWith('/api') ||
    url.hostname.includes('midtrans.com') ||
    url.pathname.includes('payments') ||
    url.pathname.includes('orders') ||
    url.pathname.includes('auth')
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // KEAMANAN DATA FINANSIAL: Jangan pernah meng-cache API keuangan, pesanan, autentikasi, atau Midtrans
  if (request.method !== 'GET' || isFinancialOrApiRequest(url)) {
    event.respondWith(
      fetch(request, { cache: 'no-store' }).catch(() => {
        if (request.mode === 'navigate') {
          return caches.match(OFFLINE_URL);
        }
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Koneksi terputus. Data transaksi memerlukan internet aktif.',
          }),
          {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      })
    );
    return;
  }

  // Navigasi halaman SPA: Network-first, fallback ke cache atau offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match(OFFLINE_URL);
        })
    );
    return;
  }

  // Aset statis & gambar: Stale-While-Revalidate agar saat ganti foto baru tetap langsung ter-update
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached || caches.match(OFFLINE_URL));

      return cached || networkFetch;
    })
  );
});
