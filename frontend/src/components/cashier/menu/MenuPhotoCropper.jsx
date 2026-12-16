import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Maximize2,
  Minimize2,
  Move,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

const OUT_W = 800;
const OUT_H = 600;
const BG_PRESETS = [
  { label: 'Krem', value: '#f3e8d8' },
  { label: 'Putih', value: '#ffffff' },
  { label: 'Gelap', value: '#2c1a12' },
];

export default function MenuPhotoCropper({
  sourceUrl,
  onCroppedChange,
  onDone,
}) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const dragStateRef = useRef(null);

  const [imgLoaded, setImgLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [minZoom, setMinZoom] = useState(0.55);
  const [fitZoom, setFitZoom] = useState(0.75);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [bgColor, setBgColor] = useState('#f3e8d8');
  const [isDragging, setIsDragging] = useState(false);

  const clampOffsets = useCallback((nextX, nextY, targetZoom) => {
    const img = imgRef.current;
    if (!img) return { x: nextX, y: nextY };

    const coverScale = Math.max(OUT_W / img.naturalWidth, OUT_H / img.naturalHeight);
    const drawW = img.naturalWidth * coverScale * targetZoom;
    const drawH = img.naturalHeight * coverScale * targetZoom;

    const extraMargin = targetZoom < 1 ? 0.06 : 0;
    const maxOffsetX = Math.abs(drawW - OUT_W) / (2 * OUT_W) + extraMargin;
    const maxOffsetY = Math.abs(drawH - OUT_H) / (2 * OUT_H) + extraMargin;

    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextX)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextY)),
    };
  }, []);

  // Load image whenever sourceUrl changes
  useEffect(() => {
    if (!sourceUrl) return undefined;
    let cancelled = false;
    setImgLoaded(false);
    setLoadError('');

    const img = new Image();
    if (!sourceUrl.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;

      const coverScale = Math.max(
        OUT_W / img.naturalWidth,
        OUT_H / img.naturalHeight
      );
      const containScale = Math.min(
        OUT_W / img.naturalWidth,
        OUT_H / img.naturalHeight
      );
      const computedFit = Number((containScale / coverScale).toFixed(3));
      setFitZoom(computedFit);
      setMinZoom(Math.min(0.5, computedFit));
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setImgLoaded(true);
    };
    img.onerror = () => {
      if (cancelled) return;
      setLoadError(
        'Foto eksternal tidak mengizinkan pemotongan langsung. Silakan upload file foto dari perangkat.'
      );
    };
    img.src = sourceUrl;

    return () => {
      cancelled = true;
    };
  }, [sourceUrl]);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imgLoaded) return;

    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, OUT_W, OUT_H);

    const coverScale = Math.max(
      OUT_W / img.naturalWidth,
      OUT_H / img.naturalHeight
    );
    const drawW = img.naturalWidth * coverScale * zoom;
    const drawH = img.naturalHeight * coverScale * zoom;
    const drawX = (OUT_W - drawW) / 2 + offsetX * OUT_W;
    const drawY = (OUT_H - drawH) / 2 + offsetY * OUT_H;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  }, [imgLoaded, zoom, offsetX, offsetY, bgColor]);

  // Render canvas at 60fps whenever transform changes
  useEffect(() => {
    drawFrame();
  }, [drawFrame]);

  // Debounced export to dataURL so parent form & preview card stay in sync
  useEffect(() => {
    if (!imgLoaded || !canvasRef.current) return undefined;
    const timer = window.setTimeout(() => {
      try {
        const canvas = canvasRef.current;
        if (!canvas) return;
        let dataUrl = canvas.toDataURL('image/webp', 0.86);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        }
        onCroppedChange(dataUrl);
      } catch {
        setLoadError(
          'Foto dari link luar ini tidak bisa dipotong karena proteksi CORS. Upload file foto langsung dari perangkat.'
        );
      }
    }, 110);

    return () => window.clearTimeout(timer);
  }, [imgLoaded, zoom, offsetX, offsetY, bgColor, onCroppedChange]);

  function applyZoom(nextZoomRaw) {
    const clampedZoom = Math.max(minZoom, Math.min(3, Number(nextZoomRaw)));
    const clampedPos = clampOffsets(offsetX, offsetY, clampedZoom);
    setZoom(clampedZoom);
    setOffsetX(clampedPos.x);
    setOffsetY(clampedPos.y);
  }

  function nudge(dx, dy) {
    const clampedPos = clampOffsets(offsetX + dx, offsetY + dy, zoom);
    setOffsetX(clampedPos.x);
    setOffsetY(clampedPos.y);
  }

  function handleReset() {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  }

  function handlePointerDown(e) {
    if (!imgLoaded || !canvasRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startOffsetX: offsetX,
      startOffsetY: offsetY,
    };
    setIsDragging(true);
  }

  function handlePointerMove(e) {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const deltaX = (e.clientX - drag.startClientX) / rect.width;
    const deltaY = (e.clientY - drag.startClientY) / rect.height;
    const clamped = clampOffsets(
      drag.startOffsetX + deltaX,
      drag.startOffsetY + deltaY,
      zoom
    );
    setOffsetX(clamped.x);
    setOffsetY(clamped.y);
  }

  function handlePointerUp(e) {
    if (dragStateRef.current?.pointerId === e.pointerId) {
      dragStateRef.current = null;
      setIsDragging(false);
    }
  }

  function handleWheel(e) {
    if (!imgLoaded) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.08 : -0.08;
    applyZoom(zoom + step);
  }

  const showBgPicker = useCallback(() => {
    const img = imgRef.current;
    if (!img || !imgLoaded) return false;
    const coverScale = Math.max(
      OUT_W / img.naturalWidth,
      OUT_H / img.naturalHeight
    );
    const drawW = img.naturalWidth * coverScale * zoom;
    const drawH = img.naturalHeight * coverScale * zoom;
    return drawW < OUT_W - 2 || drawH < OUT_H - 2;
  }, [imgLoaded, zoom])();

  if (loadError) {
    return (
      <div className="rounded-xl bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-950 ring-1 ring-amber-200">
        {loadError}
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl bg-cream-50 p-3 ring-1 ring-cream-200">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-espresso-900">
          <Move className="h-3.5 w-3.5 text-caramel-600" />
          Atur Posisi &amp; Ukuran Foto
        </span>
        <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-coffee-600 ring-1 ring-cream-200">
          {Math.round(zoom * 100)}%
        </span>
      </div>

      {/* Interactive 4:3 Canvas */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className={`relative aspect-[4/3] w-full touch-none overflow-hidden rounded-xl bg-cream-100 shadow-inner ring-2 select-none ${
          isDragging
            ? 'cursor-grabbing ring-amber-cta'
            : 'cursor-grab ring-cream-200'
        }`}
      >
        <canvas
          ref={canvasRef}
          width={OUT_W}
          height={OUT_H}
          className="h-full w-full block"
        />

        {/* Grid Bantu 3x3 */}
        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div key={idx} className="border border-white/25" />
          ))}
        </div>

        <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-espresso-950/70 px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-white backdrop-blur-xs">
          Tarik foto untuk menggeser • Scroll untuk zoom
        </span>
      </div>

      {/* Slider Perbesar / Perkecil */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => applyZoom(zoom - 0.1)}
            title="Perkecil foto"
            aria-label="Perkecil foto"
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-white text-espresso-900 ring-1 ring-cream-200 hover:bg-cream-100"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>

          <input
            type="range"
            min={minZoom}
            max={3}
            step={0.02}
            value={zoom}
            onChange={(e) => applyZoom(Number(e.target.value))}
            aria-label="Ukuran zoom foto"
            className="h-1.5 w-full cursor-pointer accent-caramel-600"
          />

          <button
            type="button"
            onClick={() => applyZoom(zoom + 0.1)}
            title="Perbesar foto"
            aria-label="Perbesar foto"
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-white text-espresso-900 ring-1 ring-cream-200 hover:bg-cream-100"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Preset Ukuran Cepat */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setZoom(fitZoom);
                setOffsetX(0);
                setOffsetY(0);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-coffee-700 ring-1 ring-cream-200 hover:bg-cream-100"
            >
              <Minimize2 className="h-3 w-3" />
              Muat Utuh
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffsetX(0);
                setOffsetY(0);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-coffee-700 ring-1 ring-cream-200 hover:bg-cream-100"
            >
              <Maximize2 className="h-3 w-3" />
              Isi Penuh
            </button>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-caramel-600 ring-1 ring-cream-200 hover:bg-cream-100"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Tombol Geser Presisi Kiri / Atas / Bawah / Kanan */}
      <div className="flex items-center justify-between gap-2 border-t border-cream-200/80 pt-2.5">
        <span className="text-[10px] font-bold text-coffee-600">
          Geser Halus:
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => nudge(-0.04, 0)}
            title="Geser ke kiri"
            aria-label="Geser foto ke kiri"
            className="inline-flex h-7 cursor-pointer items-center gap-0.5 rounded-lg bg-white px-2 text-[10px] font-bold text-espresso-900 ring-1 ring-cream-200 hover:bg-cream-100 active:scale-95"
          >
            <ArrowLeft className="h-3 w-3" />
            Kiri
          </button>
          <button
            type="button"
            onClick={() => nudge(0, -0.04)}
            title="Geser ke atas"
            aria-label="Geser foto ke atas"
            className="inline-flex h-7 cursor-pointer items-center gap-0.5 rounded-lg bg-white px-2 text-[10px] font-bold text-espresso-900 ring-1 ring-cream-200 hover:bg-cream-100 active:scale-95"
          >
            <ArrowUp className="h-3 w-3" />
            Atas
          </button>
          <button
            type="button"
            onClick={() => nudge(0, 0.04)}
            title="Geser ke bawah"
            aria-label="Geser foto ke bawah"
            className="inline-flex h-7 cursor-pointer items-center gap-0.5 rounded-lg bg-white px-2 text-[10px] font-bold text-espresso-900 ring-1 ring-cream-200 hover:bg-cream-100 active:scale-95"
          >
            <ArrowDown className="h-3 w-3" />
            Bawah
          </button>
          <button
            type="button"
            onClick={() => nudge(0.04, 0)}
            title="Geser ke kanan"
            aria-label="Geser foto ke kanan"
            className="inline-flex h-7 cursor-pointer items-center gap-0.5 rounded-lg bg-white px-2 text-[10px] font-bold text-espresso-900 ring-1 ring-cream-200 hover:bg-cream-100 active:scale-95"
          >
            Kanan
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Pilihan Warna Latar Bila Foto Diperkecil */}
      {showBgPicker && (
        <div className="flex items-center justify-between gap-2 border-t border-cream-200/80 pt-2">
          <span className="text-[10px] font-bold text-coffee-600">
            Warna Latar Sisa Ruang:
          </span>
          <div className="flex items-center gap-1.5">
            {BG_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => setBgColor(preset.value)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ring-1 transition ${
                  bgColor === preset.value
                    ? 'bg-espresso-900 text-amber-cta ring-espresso-900'
                    : 'bg-white text-coffee-700 ring-cream-200'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full ring-1 ring-black/15"
                  style={{ backgroundColor: preset.value }}
                />
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {onDone && (
        <button
          type="button"
          onClick={onDone}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-espresso-900 py-2 text-[11px] font-extrabold text-amber-cta transition hover:bg-coffee-700"
        >
          <Check className="h-3.5 w-3.5" />
          Selesai Atur Posisi Foto
        </button>
      )}
    </div>
  );
}
