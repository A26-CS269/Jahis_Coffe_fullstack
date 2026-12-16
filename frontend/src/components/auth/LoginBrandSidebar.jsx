export default function LoginBrandSidebar() {
  return (
    <div className="hidden flex-col justify-between bg-gradient-to-br from-espresso-950 via-espresso-900 to-caramel-600 p-8 text-white md:col-span-5 md:flex">
      <div>
        <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-md">
          <img
            src="/images/jahis-logo-full.png"
            alt="JahisCoffee"
            className="h-full w-full object-contain"
          />
        </div>
        <h2 className="mt-6 font-display text-2xl leading-snug font-bold">
          Nikmati Pengalaman Pesan Kopi Lebih Cepat
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-cream-100/85">
          Masuk untuk menyimpan riwayat pesanan secara otomatis atau kelola
          antrean seduhan melalui Panel Kasir &amp; Barista.
        </p>
      </div>

      <div className="rounded-2xl bg-white/10 p-4 text-xs ring-1 ring-white/15 backdrop-blur-xs">
        <p className="font-bold text-amber-cta">Wajib Login untuk Memesan</p>
        <p className="mt-1 text-cream-100/85">
          Agar antrean aman dari pesanan palsu/kejahilan, pemesanan mandiri
          menggunakan akun &amp; QRIS otomatis. Untuk bayar cash, silakan pesan
          langsung di kasir.
        </p>
      </div>
    </div>
  );
}
