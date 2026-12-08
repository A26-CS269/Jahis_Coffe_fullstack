# JahisCoffee — Cafe Ordering & QRIS Payment Web App

Aplikasi pemesanan kafe **JahisCoffee** berbasis *Single Page Application* (SPA) yang responsif untuk desktop dan mobile, dukungan Progressive Web App (PWA), backend REST API dengan PostgreSQL, serta integrasi pembayaran instan **Midtrans Snap (QRIS)**.

## Arsitektur & Tech Stack

### Frontend
- **React 19**: Hooks modern, `React.Suspense`, dan `React.lazy` untuk pemuatan awal yang ringan.
- **Vite 8**: Bundler ES Modules dengan HMR instan.
- **Tailwind CSS v4**: `@tailwindcss/vite` dengan `@theme` custom palette JahisCoffee (Dark Espresso, Warm Cream, Dark Coffee Brown, Caramel, Golden Amber).
- **React Router v7**: Navigasi SPA dengan proteksi rute berbasis peran (`customer`, `cashier`, `admin`) dan *automatic session recovery*.
- **Lucide React**: Ikon SVG ringan dan konsisten.
- **PWA & Offline**: `manifest.webmanifest`, `sw.js` (caching aset statis + fallback `offline.html`; **endpoint finansial/API `/api/*` secara ketat tidak pernah di-cache**).

### Backend
- **Node.js v22+ LTS** & **Express.js 5** (native promise routing).
- **PostgreSQL (`pg`)** dengan *Connection Pooling*.
- **node-pg-migrate** untuk migrasi skema basis data terstruktur.
- **Joi** untuk validasi ketat payload, parameter URL, dan query string sebelum menyentuh controller.
- **bcrypt** untuk hashing password (salt rounds standar industri).

### Payment Gateway (Midtrans Snap)
- **QRIS**: Mendukung pembayaran instan dari GoPay, OVO, Dana, ShopeePay, BCA, dan seluruh aplikasi mobile banking/e-wallet berstandar QRIS.
- **Webhook Security**: Verifikasi `signature_key` menggunakan **HMAC / SHA-512** (`SHA512(order_id + status_code + gross_amount + ServerKey)`).
- **Fallback Status Sync**: Tombol sinkronisasi status mandiri di halaman **Pesanan** yang memicu pengecekan langsung ke server Midtrans apabila webhook tertunda.

---

## Cara Menjalankan Proyek

### 1. Persiapan Database (PostgreSQL)
Jalankan PostgreSQL lokal atau gunakan Docker:
```bash
docker compose up -d
```

### 2. Setup Backend
```bash
cd backend
cp .env.example .env
# Sesuaikan DATABASE_URL, JWT_SECRET, dan MIDTRANS_SERVER_KEY di .env
npm install
npm run migrate:up
npm run seed
npm run dev
```
Backend berjalan di `http://localhost:4000`.

### 3. Setup Frontend
```bash
cd frontend
cp .env.example .env
# Sesuaikan VITE_API_URL dan VITE_MIDTRANS_CLIENT_KEY
npm install
npm run dev
```
Frontend berjalan di `http://localhost:5173`.

### Akun Demo (Hasil Seed)
- **Customer**: `pelanggan@kopikita.id` / `kopikita123`
- **Kasir**: `kasir@kopikita.id` / `kasir123`
- **Admin**: `admin@kopikita.id` / `admin123`
