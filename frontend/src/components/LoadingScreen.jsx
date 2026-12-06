export default function LoadingScreen() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="flex h-16 w-16 animate-pulse items-center justify-center overflow-hidden rounded-2xl bg-white p-2 shadow-sm ring-1 ring-cream-200">
        <img
          src="/images/jahis-logo-full.png"
          alt="JahisCoffee"
          className="h-full w-full object-contain"
        />
      </div>
      <p className="text-sm font-medium text-coffee-700">Memuat JahisCoffee...</p>
    </div>
  );
}
