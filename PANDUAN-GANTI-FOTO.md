# Panduan Mengganti Foto Menu, QRIS, & Banner JahisCoffee

Aplikasi **JahisCoffee** sekarang punya **2 cara resmi** buat ganti foto menu. Keduanya sama-sama jalan dan bisa kamu pilih sesuai yang paling nyaman!

---

## Cara A (Paling Gampang): Upload Langsung dari Panel Kasir
Cocok kalau mau ganti foto menu lama, upload foto untuk **menu baru**, atau pasang **gambar QRIS toko** langsung dari browser tanpa buka folder kodingan:

1. Login pakai akun **Kasir** atau **Admin**, lalu buka **Panel Kasir** (`/kasir`).
2. Masuk ke tab **Kelola Menu**.
3. Klik tombol **Edit** pada menu yang mau diganti fotonya (atau klik **+ Tambah Menu Baru**).
4. Di bagian **Foto Minuman**, tinggal **klik / tarik file foto** (`JPG`, `PNG`, atau `WebP`) dari laptop/HP — foto otomatis dikompres dan tersimpan di `backend/uploads/menu/`.
5. Klik **Simpan Perubahan Menu** — selesai!

> **Catatan Prioritas**: Jika sebuah menu di-upload fotonya lewat **Panel Kasir**, maka foto hasil upload kasir akan diprioritaskan tampil. Kalau ingin kembali memakai foto dari folder `public/images/menu/`, klik **Hapus foto** di modal Edit Menu lalu simpan.

> **Untuk Gambar QRIS Toko (Pelanggan & Kasir)**:
> - **Cara Web**: Buka **Panel Kasir → Tab Antrean → klik tombol `Atur QRIS Kasir`**, lalu klik **Upload Foto QRIS Toko**.
> - **Cara Folder**: Atau cukup simpan file gambar QRIS biasa ke `frontend/public/images/qris-toko.jpg` (bisa juga `.jpeg`, `.png`, atau `.webp`). Gambar tersebut otomatis tampil saat Pembeli maupun Kasir membayar pakai QRIS!

---

## Cara B (Cara Folder Manual — Permanen di Kode Proyek)
Cara yang ada sebelumnya **100% masih valid & otomatis terdeteksi**! Sangat cocok kalau kamu mau menaruh foto bawaan untuk **41 menu utama** supaya ikut tersimpan rapi di repositori proyek.

1. Siapkan foto asli minuman (rasio disarankan **4:3**, misal `800x600` px, format `.jpg`, `.jpeg`, `.png`, atau `.webp`).
2. Namai file sesuai **daftar nama file (slug)** di bawah ini.
   - Contoh: Untuk **Aren Latte**, beri nama `aren-latte.jpg` (atau `.jpeg` / `.webp` / `.png`).
   - Contoh: Untuk **Matcha Strawberry**, beri nama `matcha-strawberry.jpeg`.
3. Pastikan file ditaruh di dalam folder **`menu`** berikut (jangan di luar folder `menu`):
   ```text
   frontend/public/images/menu/
   ```
4. Jika `npm run dev` sedang jalan, website otomatis *reload* dan langsung menggantikan gambar `.svg` dengan foto aslimu! *(Jika untuk production, jalankan `npm run build` di folder `frontend`)*.

---

## Cara Ganti Banner Utama (Hero) & Background Login

### 1. Foto Banner Utama (Beranda & Tentang)
Simpan 1 foto landscape (disarankan `1200x800` px) di folder `frontend/public/images/` (di luar folder `menu`) dengan nama:
- `frontend/public/images/hero-cafe.jpg` *(bisa juga `.jpeg`, `.png`, atau `.webp`)*

### 2. Background Halaman Login
Simpan 1 foto landscape (disarankan `1920x1080` px) di folder `frontend/public/images/` dengan nama:
- `frontend/public/images/login-bg.jpg` *(bisa juga `.jpeg`, `.png`, atau `.webp` — saat ini `login-bg.jpeg` sudah aktif)*

---

## Daftar Lengkap Nama File (Slug) 41 Menu Bawaan
*(Taruh di dalam `frontend/public/images/menu/` — ekstensi boleh `.jpg`, `.jpeg`, `.png`, atau `.webp`)*

### Black
- `espresso` — Espresso *(sudah ada `espresso.jpeg`)*
- `americano` — Americano *(sudah ada `americano.jpeg`)*
- `long-black` — Long Black *(sudah ada `long-black.jpeg`)*

### White
- `cappuccino` — Cappuccino *(sudah ada `cappuccino.jpeg`)*
- `coffee-latte` — Coffee Latte *(sudah ada `coffee-latte.jpeg`)*
- `magic` — Magic *(sudah ada `magic.jpeg`)*

### Milk Based Coffee
- `supresso` — Supresso
- `citrus-x-limon` — Citrus X Limon
- `aren-latte` — Aren Latte
- `creamy-aren-latte` — Creamy Aren Latte
- `caramel-latte` — Caramel Latte
- `pandan-latte` — Pandan Latte
- `vanilla-latte` — Vanilla Latte
- `spanish` — Spanish
- `moccacino` — Moccacino
- `irish-latte` — Irish Latte
- `tiramisu-latte` — Tiramisu Latte
- `hazelnut-latte` — Hazelnut Latte
- `pistachio-latte` — Pistachio Latte
- `salted-caramel-latte` — Salted Caramel Latte
- `butterscotch-latte` — Butterscotch Latte
- `sea-salt-latte` — Sea Salt Latte

### Matcha Series
- `matcha-latte` — Matcha Latte
- `pistachio-matcha` — Pistachio Matcha
- `matcha-strawberry` — Matcha Strawberry
- `matcha-berry-jam` — Matcha Berry Jam
- `choco-matcha` — Choco Matcha
- `matcha-oat-latte` — Matcha Oat Latte
- `dirty-matcha` — Dirty Matcha

### Milk Shake Series
- `chocolate` — Chocolate
- `taro` — Taro
- `matcha` — Matcha
- `red-velvet` — Red Velvet
- `oreo-cream` — Oreo Cream
- `avocado` — Avocado
- `salted-caramel` — Salted Caramel
- `nira` — Nira

### Squash Series
- `blue-ocean` — Blue Ocean *(sudah ada `blue-ocean.jpeg`)*
- `lemon` — Lemon *(sudah ada `lemon.jpeg`)*
- `markisa` — Markisa *(sudah ada `markisa.jpeg`)*
- `sirsak` — Sirsak
