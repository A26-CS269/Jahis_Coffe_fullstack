import {
  LogIn,
  LogOut,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { formatRupiah } from '../../services/api.js';

const DESKTOP_NAV_ITEMS = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/menu', label: 'Menu' },
  { to: '/tentang', label: 'Tentang Jahis' },
];

export default function TopNavbar({
  user,
  isStaff,
  isCashierOnly,
  isLoginPage,
  totalItems,
  totalAmount,
  onLogoutCashier,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-cream-200/80 bg-cream-50/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to={isCashierOnly ? '/kasir' : '/'}
          className="group flex items-center gap-2.5"
        >
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-xs ring-1 ring-cream-200 transition group-hover:scale-105">
            <img
              src="/images/jahis-logo-mark.png"
              alt="Logo JahisCoffee"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <span className="block text-lg leading-none font-extrabold tracking-tight text-espresso-900">
              Jahis<span className="text-caramel-600">Coffee</span>
            </span>
            <span className="hidden text-[10px] font-semibold tracking-wider text-coffee-500 uppercase sm:block">
              Specialty Coffee &amp; Matcha
            </span>
          </div>
        </Link>

        {/* Desktop Center Nav */}
        {!isCashierOnly && (
          <nav className="hidden items-center gap-1 rounded-full bg-white/80 p-1 ring-1 ring-cream-200/80 md:flex">
            {DESKTOP_NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    isActive
                      ? 'bg-espresso-900 text-white shadow-xs'
                      : 'text-coffee-700 hover:bg-cream-100 hover:text-espresso-900'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
            {isStaff && (
              <NavLink
                to="/kasir"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    isActive
                      ? 'bg-amber-cta text-espresso-900 shadow-xs'
                      : 'text-caramel-600 hover:bg-amber-cta/20'
                  }`
                }
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Panel Kasir
              </NavLink>
            )}
          </nav>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {isStaff && !isCashierOnly && (
            <Link
              to="/kasir"
              className="inline-flex items-center gap-1 rounded-full bg-amber-cta/20 px-2.5 py-1.5 text-xs font-bold text-espresso-900 transition hover:bg-amber-cta/35 md:hidden"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-caramel-600" />
              Kasir
            </Link>
          )}

          {/* Desktop Cart Pill */}
          {!isCashierOnly && !isLoginPage && (
            <Link
              to="/keranjang"
              className="hidden items-center gap-2 rounded-full bg-espresso-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-coffee-700 md:inline-flex"
            >
              <div className="relative">
                <ShoppingBag className="h-4 w-4 text-amber-cta" />
                {totalItems > 0 && (
                  <span className="absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-cta px-1 text-[10px] font-extrabold text-espresso-900">
                    {totalItems}
                  </span>
                )}
              </div>
              <span>
                {totalItems > 0 ? formatRupiah(totalAmount) : 'Keranjang'}
              </span>
            </Link>
          )}

          {/* Account Button */}
          {!isLoginPage &&
            (isCashierOnly ? (
              <button
                type="button"
                onClick={onLogoutCashier}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-espresso-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-coffee-700"
              >
                <LogOut className="h-3.5 w-3.5 text-amber-cta" />
                Keluar
              </button>
            ) : (
              <Link
                to="/masuk"
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-coffee-700 shadow-xs ring-1 ring-cream-200 transition hover:bg-cream-100 hover:text-espresso-900 sm:py-2"
              >
                {user ? (
                  <>
                    <User className="h-3.5 w-3.5 text-caramel-600" />
                    <span className="max-w-[90px] truncate">
                      {user.name.split(' ')[0]}
                    </span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Masuk</span>
                  </>
                )}
              </Link>
            ))}
        </div>
      </div>
    </header>
  );
}
