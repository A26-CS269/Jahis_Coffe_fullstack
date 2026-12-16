import { useEffect, useState } from 'react';

export default function GoogleSignInSection({
  loginGoogle,
  onSignedIn,
  onError,
}) {
  const [googleLoading, setGoogleLoading] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return undefined;

    const initializeGoogle = () => {
      if (!window.google?.accounts?.id) return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          setGoogleLoading(true);
          onError('');
          try {
            const signedUser = await loginGoogle(credential);
            onSignedIn(signedUser);
          } catch (err) {
            onError(err.message || 'Login Google gagal.');
          } finally {
            setGoogleLoading(false);
          }
        },
      });

      const targetEl = document.getElementById('google-signin-button');
      if (targetEl) {
        window.google.accounts.id.renderButton(targetEl, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: 320,
          locale: 'id',
        });
      }
    };

    const existingScript = document.querySelector(
      'script[data-google-identity]'
    );
    if (existingScript) {
      existingScript.addEventListener('load', initializeGoogle);
      if (window.google?.accounts?.id) initializeGoogle();
      return () =>
        existingScript.removeEventListener('load', initializeGoogle);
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
  }, [clientId, loginGoogle, onError, onSignedIn]);

  return (
    <div className="mt-5">
      <div className="mb-3 flex items-center gap-3">
        <div className="h-px flex-1 bg-cream-200" />
        <span className="text-[10px] font-bold text-coffee-500 uppercase">
          atau
        </span>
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
      {!clientId && (
        <p className="mt-2 text-center text-[10px] text-coffee-500">
          Login Google belum dikonfigurasi. Gunakan email atau demo terlebih
          dahulu.
        </p>
      )}
    </div>
  );
}
