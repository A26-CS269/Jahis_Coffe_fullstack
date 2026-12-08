import {
  Eye,
  EyeOff,
  LogOut,
  Receipt,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
  const [googleLoading, setGoogleLoading] = useState(false);

  const loginBackgroundUrl = getLoginBackgroundUrl();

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

      if (signedUser && ['cashier', 'admin'].includes(signedUser.role)) {
        navigate('/kasir', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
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

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) return undefined;

    const initializeGoogle = () => {
      if (!window.google?.accounts?.id) return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          setGoogleLoading(true);
          setErrorMsg('');
          try {
            const signedUser = await loginGoogle(credential);
            if (signedUser && ['cashier', 'admin'].includes(signedUser.role)) {
              navigate('/kasir', { replace: true });
            } else {
              navigate(from, { replace: true });
            }
          } catch (err) {
            setErrorMsg(err.message || 'Login Google gagal.');
          } finally {
            setGoogleLoading(false);
          }
        },
      });

      window.google.accounts.id.renderButton(
        document.getElementById('google-signin-button'),
        {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: 320,
          locale: 'id',
        }
      );
    };

    const existingScript = document.querySelector('script[data-google-identity]');
    if (existingScript) {
      existingScript.addEventListener('load', initializeGoogle);
      if (window.google?.accounts?.id) initializeGoogle();
      return () => existingScript.removeEventListener('load', initializeGoogle);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleIdentity = 'true';
    script.onload = initializeGoogle;
    document.head.appendChild(script);

    return () => {
      script.onload = null;
    };
  }, [from, loginGoogle, navigate]);

  if (user) {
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
              onClick={logout}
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

  return (
    <div
      className="login-coffee-bg mx-auto min-h-[calc(100vh-8rem)] max-w-4xl py-2 sm:py-6"
      style={loginBackgroundUrl ? { '--login-bg': `url(${loginBackgroundUrl})` } : undefined}
    >
      <div className="grid overflow-hidden rounded-3xl bg-white shadow-lg ring-1 ring-cream-200 md:grid-cols-12">
        {/* Left Brand Panel (Desktop) */}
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
              menggunakan akun &amp; QRIS otomatis. Untuk bayar cash, silakan
              pesan langsung di kasir.
            </p>
          </div>
        </div>

        {/* Right Auth Form */}
        <div className="p-6 sm:p-8 md:col-span-7">
          <h1 className="font-display text-2xl font-bold text-espresso-900">
            {mode === 'login' ? 'Masuk ke JahisCoffee' : 'Daftar Akun Baru'}
          </h1>
          <p className="mt-1 text-xs text-coffee-500">
            Masuk atau daftar akun dulu untuk memesan kopi, memantau status jadi/belum, atau akses panel kasir.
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

          {/* Quick Demo Fill */}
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

          {/* Google Sign-In Button (Hidden) */}
          {mode === 'login' && (
            <div className="mt-5">
              <div className="mb-3 flex items-center gap-3">
                <div className="h-px flex-1 bg-cream-200" />
                <span className="text-[10px] font-bold text-coffee-500 uppercase">atau</span>
                <div className="h-px flex-1 bg-cream-200" />
              </div>
              {googleLoading ? (
                <p className="rounded-xl bg-cream-100 px-3 py-2.5 text-center text-xs font-bold text-espresso-900">
                  Memproses login Google...
                </p>
              ) : (
                <div
                  id="google-signin-button"
                  className="flex min-h-10 justify-center overflow-hidden rounded-xl"
                />
              )}
              {!import.meta.env.VITE_GOOGLE_CLIENT_ID && (
                <p className="mt-2 text-center text-[10px] text-coffee-500">
                  Login Google belum dikonfigurasi. Gunakan email atau demo terlebih dahulu.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
