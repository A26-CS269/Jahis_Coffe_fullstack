# Panduan Mengganti Foto Menu & Banner JahisCoffee Secara Mandiri

Aplikasi **JahisCoffee** sudah mendukung **deteksi foto otomatis**. Anda cukup menaruh file foto asli (`.jpg`, `.jpeg`, `.png`, atau `.webp`) dengan nama file yang sama persis dengan *slug* menu di folder `frontend/public/images/menu/` — foto akan **otomatis menggantikan gambar ilustrasi `.svg`** tanpa perlu mengubah kode maupun database!

---

## Cara Ganti Background Halaman Login

1. Siapkan foto sendiri, disarankan landscape dengan resolusi minimal `1920x1080` px.
2. Simpan foto sebagai salah satu nama:
   - `frontend/public/images/login-bg.jpg`
   - `frontend/public/images/login-bg.jpeg`
   - `frontend/public/images/login-bg.png`
   - `frontend/public/images/login-bg.webp`
3. Gunakan hanya satu file `login-bg`.
4. Refresh browser atau restart `npm run dev`.

---

## 1. Cara Ganti Foto Banner Utama (Hero)
1. Siapkan foto asli kedai/kopi/barista (ukuran disarankan landscape, misal `1200x800` px).
2. Beri nama **`hero-cafe.jpg`** (atau `.png` / `.webp`).
3. Simpan ke folder:
   `frontend/public/images/hero-cafe.jpg`
4. Selesai! Website otomatis menampilkan foto asli tersebut.

---

## 2. Cara Ganti Foto Produk Menu
1. Siapkan foto asli minuman (rasio disarankan **4:3**, misal `800x600` px, ukuran file di bawah 500 KB agar cepat dibuka di HP).
2. Namai file sesuai **daftar nama file (slug)** di bawah ini dengan ekstensi `.jpg` / `.jpeg` / `.png` / `.webp`.
   - Contoh: Untuk menu **Aren Latte**, simpan file sebagai `aren-latte.jpg`.
   - Contoh: Untuk menu **Matcha Strawberry**, simpan file sebagai `matcha-strawberry.webp`.
3. Taruh file tersebut ke dalam folder:
   `frontend/public/images/menu/`
4. Jika sedang menjalankan `npm run dev`, browser akan langsung *reload* dan menampilkan foto baru. Jika untuk produksi, jalankan `npm run build` di folder `frontend`.
5. *(Opsional)* Jika ingin database PostgreSQL juga ikut menyimpan path foto baru, jalankan `npm run seed` di folder `backend`.

---

## 3. Daftar Nama File (Slug) Semua 41 Menu

### Black
- `espresso.jpg` — Espresso
- `americano.jpg` — Americano
- `long-black.jpg` — Long Black

### White
- `cappuccino.jpg` — Cappuccino
- `coffee-latte.jpg` — Coffee Latte
- `magic.jpg` — Magic

### Milk Based Coffee
- `supresso.jpg` — Supresso
- `citrus-x-limon.jpg` — Citrus X Limon
- `aren-latte.jpg` — Aren Latte
- `creamy-aren-latte.jpg` — Creamy Aren Latte
- `caramel-latte.jpg` — Caramel Latte
- `pandan-latte.jpg` — Pandan Latte
- `vanilla-latte.jpg` — Vanilla Latte
- `spanish.jpg` — Spanish
- `moccacino.jpg` — Moccacino
- `irish-latte.jpg` — Irish Latte
- `tiramisu-latte.jpg` — Tiramisu Latte
- `hazelnut-latte.jpg` — Hazelnut Latte
- `pistachio-latte.jpg` — Pistachio Latte
- `salted-caramel-latte.jpg` — Salted Caramel Latte
- `butterscotch-latte.jpg` — Butterscotch Latte
- `sea-salt-latte.jpg` — Sea Salt Latte

### Matcha Series
- `matcha-latte.jpg` — Matcha Latte
- `pistachio-matcha.jpg` — Pistachio Matcha
- `matcha-strawberry.jpg` — Matcha Strawberry
- `matcha-berry-jam.jpg` — Matcha Berry Jam
- `choco-matcha.jpg` — Choco Matcha
- `matcha-oat-latte.jpg` — Matcha Oat Latte
- `dirty-matcha.jpg` — Dirty Matcha

### Milk Shake Series
- `chocolate.jpg` — Chocolate
- `taro.jpg` — Taro
- `matcha.jpg` — Matcha
- `red-velvet.jpg` — Red Velvet
- `oreo-cream.jpg` — Oreo Cream
- `avocado.jpg` — Avocado
- `salted-caramel.jpg` — Salted Caramel
- `nira.jpg` — Nira

### Squash Series
- `blue-ocean.jpg` — Blue Ocean
- `lemon.jpg` — Lemon
- `markisa.jpg` — Markisa
- `sirsak.jpg` — Sirsak
