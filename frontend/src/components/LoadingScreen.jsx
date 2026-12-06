import { Coffee } from 'lucide-react';

export default function LoadingScreen() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-cream-100 text-espresso-900">
        <Coffee className="h-7 w-7" />
      </div>
      <p className="text-sm font-medium text-coffee-700">Memuat KopiKita...</p>
    </div>
  );
}
