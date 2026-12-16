import { ChevronRight, Coffee, Home, Info, ShoppingBag } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { formatRupiah } from '../../services/api.js';

const MOBILE_NAV_ITEMS = [
  { to: '/', label: 'Beranda', icon: Home, end: true },
  { to: '/menu', label: 'Menu', icon: Coffee },
  { to: '/tentang', label: 'Tentang', icon: Info },
];

export default function MobileBottomNav({
  showFloatingMobileCart,
  showBottomBar,
  totalItems,
  totalAmount,
}) {
  return (
    <>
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

      {showBottomBar && (
        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-cream-200 bg-white/95 px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(32,18,11,0.06)] backdrop-blur-md md:hidden">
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
      )}
    </>
  );
}
