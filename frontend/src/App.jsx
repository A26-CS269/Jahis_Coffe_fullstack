import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { StoreStatusProvider } from './context/StoreStatusContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const MenuPage = lazy(() => import('./pages/MenuPage.jsx'));
const AboutPage = lazy(() => import('./pages/AboutPage.jsx'));
const CartPage = lazy(() => import('./pages/CartPage.jsx'));
const OrdersPage = lazy(() => import('./pages/OrdersPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const CashierPage = lazy(() => import('./pages/CashierPage.jsx'));

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <StoreStatusProvider>
            <CartProvider>
              <Suspense fallback={<LoadingScreen />}>
              <Routes>
                <Route element={<Layout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/menu" element={<MenuPage />} />
                  <Route path="/tentang" element={<AboutPage />} />
                  <Route
                    path="/keranjang"
                    element={
                      <ProtectedRoute>
                        <CartPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/pesanan"
                    element={
                      <ProtectedRoute>
                        <OrdersPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/masuk" element={<LoginPage />} />
                  <Route
                    path="/kasir"
                    element={
                      <ProtectedRoute allowedRoles={['cashier', 'admin']}>
                        <CashierPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
              </Suspense>
            </CartProvider>
          </StoreStatusProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
