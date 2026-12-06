import {
  ChevronRight,
  Clock,
  Coffee,
  Home,
  LogIn,
  MapPin,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatRupiah } from '../services/api.js';

const MOBILE_NAV_ITEMS = [
  { to: '/', label: 'Beranda', icon: Home, end: true },
  { to: '/menu', label: 'Menu', icon: Coffee },
  { to: '/keranjang', label: 'Keranjang', icon: ShoppingBag, showBadge: true },
  { to: '/pesanan', label: 'Pesanan', icon: Receipt },
];

const DESKTOP_NAV_ITEMS = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/menu', label: 'Menu' },
  { to: '/pesanan', label: 'Pesanan' },
];

export default function Layout() {
  const { totalItems, totalAmount } = useCart();
  const { user, isStaff } = useAuth();
  const location = useLocation();

  const showFloatingMobileCart =
    totalItems > 0 &&
    location.pathname !== '/keranjang' &&
    location.pathname !== '/kasir';

  return (
    <div className="flex min-h-screen flex-col bg-cream-50 text-espresso-900">
      {/* Top Navigation Bar (Desktop & Mobile) */}
      <header className="sticky top-0 z-30 border-b border-cream-200/80 bg-cream-50/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link to="/" className="group flex items-center gap-2.5">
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

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {isStaff && (
              <Link
                to="/kasir"
                className="inline-flex items-center gap-1 rounded-full bg-amber-cta/20 px-2.5 py-1.5 text-xs font-bold text-espresso-900 transition hover:bg-amber-cta/35 md:hidden"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-caramel-600" />
                Kasir
              </Link>
            )}

            {/* Desktop Cart Pill */}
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

            {/* Account Button */}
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
          </div>
        </div>
      </header>

      {/* Main Page Content */}
      <main
        className={`mx-auto w-full max-w-6xl flex-1 px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8 lg:pt-8 ${
          showFloatingMobileCart ? 'pb-36 md:pb-12' : 'pb-24 md:pb-12'
        }`}
      >
        <Outlet />
      </main>

      {/* Desktop & Editorial Footer */}
      <footer className="hidden border-t border-cream-200 bg-white/70 md:block">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-6 text-xs text-coffee-500 sm:flex-row lg:px-8">
          <div className="flex items-center gap-3">
            <span className="font-extrabold text-espresso-900">
              Jahis<span className="text-caramel-600">Coffee</span>
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-caramel-600" />
              @jahiscoffeeshop • Terangi Jalanmu
            </span>
            <span className="hidden lg:inline">•</span>
            <span className="hidden items-center gap-1 lg:inline-flex">
              <Clock className="h-3.5 w-3.5 text-caramel-600" />
              Setiap Hari 08.00 – 22.00 WIB
            </span>
          </div>
          <div className="flex items-center gap-4 font-semibold">
            <Link to="/menu" className="hover:text-espresso-900">
              Daftar Menu
            </Link>
            <Link to="/pesanan" className="hover:text-espresso-900">
              Lacak Pesanan
            </Link>
            <span className="rounded-full bg-cream-100 px-2.5 py-0.5 text-[11px] font-bold text-coffee-700">
              QRIS Ready
            </span>
          </div>
        </div>
      </footer>

      {/* Floating Cart Bar on Mobile when cart has items */}
      {showFloatingMobileCart && (
        <div className="fixed inset-x-4 bottom-[74px] z-30 md:hidden">
          <Link
            to="/keranjang"
            className="animate-slide-up flex items-center justify-between rounded-2xl bg-espresso-900 px-4 py-3 text-white shadow-xl ring-1 ring-white/10"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-cta text-espresso-900">
                <ShoppingBag className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-extrabold">
                  {totalItems} Item di Keranjang
                </p>
                <p className="text-[11px] text-cream-200">
                  Total {formatRupiah(totalAmount)}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-xl bg-amber-cta px-3 py-1.5 text-xs font-extrabold text-espresso-900">
              Checkout
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-cream-200 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-4px_20px_rgba(32,18,11,0.06)] backdrop-blur-md md:hidden">
        {MOBILE_NAV_ITEMS.map(({ to, label, icon: Icon, end, showBadge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-semibold transition ${
                isActive
                  ? 'text-espresso-900'
                  : 'text-coffee-500 hover:text-coffee-700'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute -top-1.5 h-1 w-8 rounded-full bg-amber-cta" />
                )}
                <div className="relative">
                  <Icon
                    className="h-5 w-5"
                    strokeWidth={isActive ? 2.4 : 1.9}
                  />
                  {showBadge && totalItems > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-cta px-1 text-[10px] font-extrabold text-espresso-900">
                      {totalItems}
                    </span>
                  )}
                </div>
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
