import {
  Database,
  MessageCircle,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchSalesForecast,
  openSobatKopiChat,
} from '../../services/aiService.js';
import { formatRupiah } from '../../services/api.js';

const HOME_PROMPTS = [
  'Rekomendasi kopi susu paling favorit?',
  'Menu matcha terbaik di Jahis?',
  'Minuman segar non-coffee apa aja?',
];

export default function AiBaristaSection() {
  const [topForecast, setTopForecast] = useState([]);
  const [modelName, setModelName] = useState('');
  const [dbSynced, setDbSynced] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchSalesForecast(7)
      .then((data) => {
        if (!mounted) return;
        if (Array.isArray(data?.menu_ranking)) {
          setTopForecast(data.menu_ranking.slice(0, 4));
          setModelName(data.model_used || 'AI Forecast');
          setDbSynced(Boolean(data.db_synced));
        }
      })
      .catch(() => {
        // Sembunyikan list ranking bila backend belum dinyalakan
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-espresso-950 via-espresso-900 to-coffee-900 p-5 text-white shadow-lg ring-1 ring-white/10 sm:p-7">
      <div className="grid items-center gap-6 lg:grid-cols-12">
        {/* Left: Sobat Kopi AI Barista CTA */}
        <div className="space-y-3.5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-cta/20 px-3 py-1 text-[11px] font-extrabold text-amber-cta ring-1 ring-amber-cta/40">
              <Sparkles className="h-3.5 w-3.5" />
              FITUR PINTAR • SOBAT KOPI JAHIS AI
            </span>
            {dbSynced && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                <Database className="h-2.5 w-2.5" />
                Tersinkron Stok Live
              </span>
            )}
          </div>

          <h2 className="font-display text-xl leading-snug font-bold sm:text-2xl">
            Bingung Pilih Menu? Ngobrol Langsung dengan{' '}
            <span className="text-amber-cta">Barista AI</span> Kami!
          </h2>

          <p className="max-w-xl text-xs leading-relaxed text-cream-100/85 sm:text-sm">
            Terhubung langsung dengan katalog &amp; ketersediaan stok real-time
            JahisCoffee. Ceritakan seleramu — <strong>Sobat Kopi Jahis</strong>{' '}
            siap merekomendasikan racikan yang pas buat harimu!
          </p>

          <div className="flex flex-wrap gap-2 pt-0.5">
            {HOME_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => openSobatKopiChat(prompt)}
                className="cursor-pointer rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-cream-100 ring-1 ring-white/15 transition hover:bg-amber-cta/25 hover:text-white hover:ring-amber-cta"
              >
                &ldquo;{prompt}&rdquo;
              </button>
            ))}
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => openSobatKopiChat()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-cta px-5 py-3 text-xs font-extrabold text-espresso-900 shadow-md transition hover:bg-amber-hover active:scale-95 sm:text-sm"
            >
              <MessageCircle className="h-4 w-4 stroke-[2.5]" />
              Tanya Sobat Kopi AI Sekarang
            </button>
          </div>
        </div>

        {/* Right: AI Demand Forecast + DB Price Sync */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-xs sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-cta">
                <TrendingUp className="h-4 w-4" />
                Prediksi Tren Minggu Ini
              </span>
              {modelName && (
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-cream-200">
                  {modelName}
                </span>
              )}
            </div>

            {topForecast.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {topForecast.map((item, idx) => {
                  const maxQty = topForecast[0]?.total_predicted_qty || 1;
                  const pct = Math.max(
                    18,
                    Math.round((item.total_predicted_qty / maxQty) * 100)
                  );
                  const title = item.display_name || item.menu_name;

                  return (
                    <li key={item.menu_name} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <Link
                          to="/menu"
                          className="truncate font-bold text-white hover:text-amber-cta"
                        >
                          #{idx + 1} {title}
                        </Link>
                        <span className="shrink-0 text-[11px] font-semibold text-cream-200">
                          {item.unit_price
                            ? `${formatRupiah(item.unit_price)} • `
                            : ''}
                          ~{item.total_predicted_qty} cup
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-amber-cta transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-cream-200/85">
                Klik tombol <strong>Tanya Sobat Kopi AI</strong> untuk mencari
                tahu menu kopi susu, matcha, dan minuman segar paling populer
                minggu ini di JahisCoffee!
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
