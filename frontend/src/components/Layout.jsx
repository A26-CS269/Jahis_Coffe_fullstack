import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import SobatKopiChatbot from './chatbot/SobatKopiChatbot.jsx';
import Footer from './layout/Footer.jsx';
import MobileBottomNav from './layout/MobileBottomNav.jsx';
import StoreStatusBanner from './layout/StoreStatusBanner.jsx';
import TopNavbar from './layout/TopNavbar.jsx';

export default function Layout() {
  const { totalItems, totalAmount } = useCart();
  const { user, isStaff, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isCashierOnly = isStaff && location.pathname === '/kasir';
  const isLoginPage = location.pathname === '/masuk';
  const showFloatingMobileCart =
    !isCashierOnly && totalItems > 0 && location.pathname !== '/keranjang';

  async function handleLogoutCashier() {
    await logout();
    navigate('/masuk', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream-50 text-espresso-900">
      <TopNavbar
        user={user}
        isStaff={isStaff}
        isCashierOnly={isCashierOnly}
        isLoginPage={isLoginPage}
        totalItems={totalItems}
        totalAmount={totalAmount}
        onLogoutCashier={handleLogoutCashier}
      />

      {!isCashierOnly && !isLoginPage && <StoreStatusBanner />}

      <main
        className={`mx-auto w-full max-w-6xl flex-1 px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8 lg:pt-8 ${
          showFloatingMobileCart ? 'pb-36 md:pb-12' : 'pb-24 md:pb-12'
        }`}
      >
        <Outlet />
      </main>

      {!isCashierOnly && !isLoginPage && <Footer />}

      <MobileBottomNav
        showFloatingMobileCart={showFloatingMobileCart && !isCashierOnly}
        showBottomBar={!isCashierOnly && !isLoginPage}
        totalItems={totalItems}
        totalAmount={totalAmount}
      />

      {!isLoginPage && (
        <SobatKopiChatbot
          hasMobileFloatingCart={showFloatingMobileCart && !isCashierOnly}
          hasMobileBottomBar={!isCashierOnly && !isLoginPage}
        />
      )}
    </div>
  );
}
