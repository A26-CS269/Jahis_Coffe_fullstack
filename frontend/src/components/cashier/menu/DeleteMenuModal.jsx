import { Trash2 } from 'lucide-react';

export default function DeleteMenuModal({
  product,
  deleting,
  conflictMsg,
  onCancel,
  onConfirmDelete,
  onMarkSoldOut,
}) {
  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/60 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!deleting) onCancel();
      }}
    >
      <div
        className="animate-slide-up w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-cream-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-200">
            <Trash2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-espresso-900">
              Hapus Menu &ldquo;{product.name}&rdquo;?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-coffee-600">
              Menu yang dihapus akan hilang permanen dari katalog. Jika kamu
              hanya ingin menonaktifkan sementara, cukup tandai menu sebagai{' '}
              <strong>Habis</strong>.
            </p>
          </div>
        </div>

        {conflictMsg && (
          <div className="mt-4 rounded-2xl bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950 ring-1 ring-amber-200">
            <p className="font-bold">Tidak dapat dihapus permanen</p>
            <p className="mt-0.5 text-[11px] text-amber-900">{conflictMsg}</p>
          </div>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="cursor-pointer rounded-xl bg-cream-100 px-4 py-2.5 text-xs font-bold text-espresso-900 hover:bg-cream-200 disabled:opacity-50"
          >
            Batal
          </button>

          {conflictMsg && product.is_available ? (
            <button
              type="button"
              onClick={() => onMarkSoldOut(product)}
              className="cursor-pointer rounded-xl bg-amber-cta px-4 py-2.5 text-xs font-extrabold text-espresso-900 hover:bg-amber-hover"
            >
              Tandai Habis Saja
            </button>
          ) : !conflictMsg ? (
            <button
              type="button"
              disabled={deleting}
              onClick={onConfirmDelete}
              className="cursor-pointer rounded-xl bg-red-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-red-700 disabled:opacity-60"
            >
              {deleting ? 'Menghapus...' : 'Ya, Hapus Menu'}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
