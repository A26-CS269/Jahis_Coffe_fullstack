# Panduan Aktifkan Login Google

## 1. Buat OAuth Client ID

1. Buka Google Cloud Console: https://console.cloud.google.com/
2. Buat atau pilih project JahisCoffee.
3. Buka **APIs & Services → OAuth consent screen**.
4. Pilih **External**, isi nama aplikasi, email support, dan informasi wajib.
5. Buka **APIs & Services → Credentials**.
6. Klik **Create Credentials → OAuth client ID**.
7. Pilih **Web application**.
8. Tambahkan JavaScript origin:
   - Development: `http://localhost:5173`
   - Production: domain aplikasi yang sudah dipakai, misalnya `https://domain-jahiscoffee.com`
9. Salin **Client ID** yang memiliki format `...apps.googleusercontent.com`.

## 2. Isi Konfigurasi Backend

Buat `backend/.env` bila belum ada, lalu tambahkan:

```env
GOOGLE_CLIENT_ID=ID_GOOGLE_KAMU.apps.googleusercontent.com
```

## 3. Isi Konfigurasi Frontend

Buat `frontend/.env` bila belum ada, lalu tambahkan:

```env
VITE_GOOGLE_CLIENT_ID=ID_GOOGLE_KAMU.apps.googleusercontent.com
```

Nilai `GOOGLE_CLIENT_ID` dan `VITE_GOOGLE_CLIENT_ID` wajib sama persis.

## 4. Jalankan Migration dan Server

```bash
cd backend
npm run migrate:up
npm run dev
```

Terminal frontend:

```bash
cd frontend
npm run dev
```

## Cara Kerja

- Google memverifikasi identitas pengguna.
- Backend memverifikasi ID token Google kembali di server.
- Email Google yang sudah terverifikasi akan dibuat sebagai akun customer.
- Jika email Google sama dengan akun email/password lama, akun tersebut akan dihubungkan dengan Google.
- Akun kasir/admin tidak dibuat atau diturunkan menjadi customer melalui login Google.
