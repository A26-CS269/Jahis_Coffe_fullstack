import { LogOut, Receipt, ShieldCheck, User } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AccountProfileCard({ user, isStaff, onLogout }) {
  return (
    <div className="mx-auto max-w-md py-4">
      <div className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-cream-200 sm:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-cream-100 text-espresso-900">
          <User className="h-8 w-8" />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold text-espresso-900">
          {user.name}
        </h1>
        <p className="mt-0.5 text-xs text-coffee-500">{user.email}</p>
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-cta/20 px-3.5 py-1 text-[11px] font-extrabold text-espresso-900 uppercase">
          <ShieldCheck className="h-3.5 w-3.5 text-caramel-600" />
          Role: {user.role}
        </span>

        <div className="mt-6 grid gap-2.5">
          {isStaff && (
            <Link
              to="/kasir"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-cta py-3 text-xs font-extrabold text-espresso-900 transition hover:bg-amber-hover"
            >
              <ShieldCheck className="h-4 w-4" />
              Buka Panel Kasir &amp; Barista
            </Link>
          )}
          <Link
            to="/pesanan"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cream-100 py-3 text-xs font-bold text-espresso-900 transition hover:bg-cream-200"
          >
            <Receipt className="h-4 w-4" />
            Lihat Riwayat Pesanan
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-espresso-900 py-3 text-xs font-bold text-white transition hover:bg-coffee-700"
          >
            <LogOut className="h-4 w-4" />
            Keluar dari Akun
          </button>
        </div>
      </div>
    </div>
  );
}
