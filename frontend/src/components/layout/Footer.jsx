import { Clock, Instagram } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-espresso-950 text-cream-100">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <p className="font-display text-lg font-bold text-white">
            Jahis<span className="text-amber-cta">Coffee</span>
          </p>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-cream-200/75">
            Kopi dan matcha pilihan untuk menemani setiap langkahmu. Terangi
            jalanmu, satu tegukan demi satu cerita.
          </p>
        </div>

        <div>
          <p className="text-xs font-extrabold tracking-wider text-amber-cta uppercase">
            Navigasi
          </p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-cream-100">
            <Link to="/" className="hover:text-amber-cta">
              Beranda
            </Link>
            <Link to="/menu" className="hover:text-amber-cta">
              Menu
            </Link>
            <Link to="/tentang" className="hover:text-amber-cta">
              Tentang Jahis
            </Link>
          </div>
        </div>

        <div className="md:text-right">
          <p className="text-xs font-extrabold tracking-wider text-amber-cta uppercase">
            Terhubung
          </p>
          <a
            href="https://instagram.com/jahiscoffeeshop"
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-white hover:text-amber-cta"
          >
            <Instagram className="h-4 w-4" />
            @jahiscoffeeshop
          </a>
          <p className="mt-2 inline-flex items-center gap-2 text-xs text-cream-200/75 md:justify-end">
            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-cta" />
            <span>07.00–17.00 WIB (Fleksibel / Buka Malam Masa Ujian)</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
