import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-[70px] z-50 flex flex-col items-center gap-2 px-4 md:top-auto md:right-6 md:bottom-6 md:left-auto md:items-end md:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`animate-slide-up pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-semibold shadow-lg ring-1 backdrop-blur-md ${
              toast.type === 'error'
                ? 'bg-red-950/95 text-red-50 ring-red-400/30'
                : toast.type === 'info'
                ? 'bg-espresso-900/95 text-cream-50 ring-amber-cta/30'
                : 'bg-espresso-900/95 text-white ring-white/10'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            ) : toast.type === 'info' ? (
              <Info className="h-4 w-4 shrink-0 text-amber-cta" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-cta" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Tutup notifikasi"
              className="cursor-pointer rounded-lg p-0.5 text-white/60 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast harus digunakan di dalam ToastProvider');
  }
  return ctx;
}
