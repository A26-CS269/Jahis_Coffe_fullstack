import { Eye, EyeOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AccountProfileCard from '../components/auth/AccountProfileCard.jsx';
import GoogleSignInSection from '../components/auth/GoogleSignInSection.jsx';
import LoginBrandSidebar from '../components/auth/LoginBrandSidebar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getLoginBackgroundUrl } from '../utils/menuImages.js';

const DEMO_ACCOUNTS = [
  {
    label: 'Demo Pelanggan',
    email: 'pelanggan@kopikita.id',
    pass: 'kopikita123',
  },
  {
    label: 'Demo Kasir',
    email: 'kasir@kopikita.id',
    pass: 'kasir123',
  },
];

export default function LoginPage() {
  const { user, login, register, loginGoogle, logout, isStaff } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const loginBackgroundUrl = getLoginBackgroundUrl();

  const handleAfterSignIn = useCallback(
    (signedUser) => {
      if (signedUser && ['cashier', 'admin'].includes(signedUser.role)) {
        navigate('/kasir', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    },
    [from, navigate]
  );

  useEffect(() => {
    if (user && ['cashier', 'admin'].includes(user.role)) {
      navigate('/kasir', { replace: true });
    }
  }, [navigate, user]);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const signedUser =
        mode === 'login'
          ? await login(email, password)
          : await register(name, email, password);
      handleAfterSignIn(signedUser);
    } catch (err) {
      setErrorMsg(err.message || 'Autentikasi gagal.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemoAccount(demo) {
    setMode('login');
    setEmail(demo.email);
    setPassword(demo.pass);
    setErrorMsg('');
  }

  if (user) {
    return (
      <AccountProfileCard user={user} isStaff={isStaff} onLogout={logout} />
    );
  }

  return (
    <div
      className="login-coffee-bg mx-auto min-h-[calc(100vh-8rem)] max-w-4xl py-2 sm:py-6"
      style={
        loginBackgroundUrl
          ? { '--login-bg': `url(${loginBackgroundUrl})` }
          : undefined
      }
    >
      <div className="grid overflow-hidden rounded-3xl bg-white shadow-lg ring-1 ring-cream-200 md:grid-cols-12">
        <LoginBrandSidebar />

        <div className="p-6 sm:p-8 md:col-span-7">
          <h1 className="font-display text-2xl font-bold text-espresso-900">
            {mode === 'login' ? 'Masuk ke JahisCoffee' : 'Daftar Akun Baru'}
          </h1>
          <p className="mt-1 text-xs text-coffee-500">
            Masuk atau daftar akun dulu untuk memesan kopi, memantau status
            jadi/belum, atau akses panel kasir.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-coffee-700">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama lengkap kamu"
                  className="w-full rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-coffee-700">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-coffee-700">
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-xl bg-cream-50 py-2.5 pr-10 pl-3.5 text-xs text-espresso-900 ring-1 ring-cream-200 focus:ring-2 focus:ring-amber-cta focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={
                    showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'
                  }
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-coffee-500 hover:text-espresso-900"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer rounded-xl bg-amber-cta py-3 text-xs font-extrabold text-espresso-900 shadow-xs transition hover:bg-amber-hover disabled:opacity-60 sm:text-sm"
            >
              {loading
                ? 'Memproses...'
                : mode === 'login'
                ? 'Masuk'
                : 'Daftar Sekarang'}
            </button>
          </form>

          <div className="mt-5 border-t border-cream-100 pt-4">
            <p className="mb-2 text-[11px] font-bold text-coffee-500">
              Isi Cepat Akun Demo:
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => fillDemoAccount(demo)}
                  className="cursor-pointer rounded-lg bg-cream-100 px-3 py-1.5 text-[11px] font-bold text-espresso-900 transition hover:bg-cream-200"
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setErrorMsg('');
            }}
            className="mt-5 w-full cursor-pointer text-center text-xs font-bold text-caramel-600 hover:underline"
          >
            {mode === 'login'
              ? 'Belum punya akun? Daftar di sini'
              : 'Sudah punya akun? Masuk'}
          </button>

          {mode === 'login' && (
            <GoogleSignInSection
              loginGoogle={loginGoogle}
              onSignedIn={handleAfterSignIn}
              onError={setErrorMsg}
            />
          )}
        </div>
      </div>
    </div>
  );
}
