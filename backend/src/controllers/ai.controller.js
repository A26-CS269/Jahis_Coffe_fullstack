import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { getStoreStatusData } from './store.controller.js';

const FORECAST_NAME_ALIASES = {
  'sea salt': 'sea-salt-latte',
  coklat: 'chocolate',
  cokelat: 'chocolate',
};

function formatRupiahPlain(amount) {
  return `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;
}

async function fetchLiveDbMenuAndSales() {
  try {
    const [productsRes, salesRes] = await Promise.all([
      query(`
        SELECT
          p.id,
          p.name,
          p.slug,
          p.description,
          p.price,
          p.image_url,
          p.is_favorite,
          p.is_available,
          c.name AS category_name,
          c.slug AS category_slug
        FROM products p
        JOIN categories c ON c.id = p.category_id
        ORDER BY p.is_favorite DESC, c.sort_order ASC, p.name ASC
      `),
      query(`
        SELECT
          oi.product_id,
          oi.product_name,
          COALESCE(SUM(oi.quantity), 0)::int AS qty_sold,
          COALESCE(SUM(oi.subtotal), 0)::int AS revenue
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE o.status IN ('preparing', 'ready', 'completed')
          AND o.created_at >= now() - INTERVAL '30 days'
        GROUP BY oi.product_id, oi.product_name
        ORDER BY qty_sold DESC
      `),
    ]);

    return {
      dbConnected: true,
      products: productsRes.rows,
      recentSales: salesRes.rows,
    };
  } catch {
    return {
      dbConnected: false,
      products: [],
      recentSales: [],
    };
  }
}

function matchForecastMenuToProduct(menuName, products) {
  if (!menuName || !products.length) return null;
  const norm = menuName.trim().toLowerCase();

  // 1. Exact name or slug match
  const exact = products.find(
    (p) => p.name.toLowerCase() === norm || p.slug.toLowerCase() === norm
  );
  if (exact) return exact;

  // 2. Known alias map (e.g. "Sea Salt" -> "sea-salt-latte", "Coklat" -> "chocolate")
  const aliasSlug = FORECAST_NAME_ALIASES[norm];
  if (aliasSlug) {
    const aliased = products.find((p) => p.slug === aliasSlug);
    if (aliased) return aliased;
  }

  // 3. Substring match
  return (
    products.find(
      (p) =>
        p.name.toLowerCase().includes(norm) ||
        norm.includes(p.name.toLowerCase())
    ) || null
  );
}

function buildDbContextMessages(products, recentSales, storeStatus) {
  const statusLine = storeStatus
    ? `Status Operasional Kedai Saat Ini (${storeStatus.current_time_wib} WIB): ${storeStatus.title}. ${storeStatus.message}${storeStatus.custom_note ? ` Info Kasir: ${storeStatus.custom_note}.` : ''} Jadwal buka formal: 07.00–17.00 WIB (fleksibel bisa buka malam saat masa ujian).`
    : 'Jadwal buka formal: 07.00–17.00 WIB (fleksibel saat masa ujian).';

  if (!products.length) {
    return [
      { role: 'user', content: `[INFO OPERASIONAL JAHISCOFFEE] ${statusLine}` },
      {
        role: 'assistant',
        content: 'Siap, saya akan menginformasikan status operasional tersebut.',
      },
    ];
  }

  const available = products.filter((p) => p.is_available);
  const soldOut = products.filter((p) => !p.is_available);
  const favorites = available.filter((p) => p.is_favorite);

  const favList = favorites
    .slice(0, 12)
    .map((p) => `${p.name} (${formatRupiahPlain(p.price)}, ${p.category_name})`)
    .join('; ');

  const allGrouped = available
    .map((p) => `${p.name}: ${formatRupiahPlain(p.price)}`)
    .join(', ');

  const soldOutNames = soldOut.map((p) => p.name).join(', ');
  const topActual = recentSales
    .slice(0, 5)
    .map((s) => `${s.product_name} (${s.qty_sold} cup)`)
    .join(', ');

  const contextParts = [
    `[DATA REAL-TIME DATABASE JAHISCOFFEE SAAT INI]`,
    statusLine,
    `Total menu tersedia: ${available.length} minuman.`,
    favList ? `Menu Favorit Rekomendasi Barista: ${favList}.` : '',
    `Daftar Harga Menu Tersedia: ${allGrouped}.`,
    soldOutNames
      ? `Menu yang SEDANG HABIS hari ini (jangan rekomendasikan): ${soldOutNames}.`
      : 'Semua menu sedang tersedia lengkap hari ini.',
    topActual ? `Penjualan terlaris di kedai saat ini: ${topActual}.` : '',
    `Pemesanan di web JahisCoffee memakai sistem Ambil Mandiri di counter bar dengan pembayaran QRIS (atau Tunai/QRIS langsung lewat Kasir). Gunakan data real-time ini untuk menjawab pelanggan.`,
  ]
    .filter(Boolean)
    .join(' ');

  return [
    { role: 'user', content: contextParts },
    {
      role: 'assistant',
      content:
        'Siap! Saya Sobat Kopi Jahis akan memberikan rekomendasi mengacu pada daftar menu, harga, dan ketersediaan stok real-time database JahisCoffee tersebut.',
    },
  ];
}

function buildLocalFallbackChatReply(userMessage, products) {
  const q = userMessage.toLowerCase();
  const available = products.filter((p) => p.is_available);
  const favorites = available.filter((p) => p.is_favorite);

  if (q.includes('matcha')) {
    const matchas = available
      .filter((p) => p.category_slug === 'matcha-series')
      .slice(0, 4);
    if (matchas.length > 0) {
      return `Untuk pecinta **Matcha**, ini pilihan terbaik yang sedang tersedia di JahisCoffee:\n${matchas
        .map(
          (p) =>
            `- **${p.name}** (${formatRupiahPlain(p.price)}) — ${p.description || 'Matcha lembut & creamy'}`
        )
        .join('\n')}\n\nKamu bisa pilih penyajian **Ice** atau **Hot** langsung di halaman Menu ya! ☕✨`;
    }
  }

  if (q.includes('segar') || q.includes('non') || q.includes('squash') || q.includes('shake')) {
    const nonCoffee = available
      .filter((p) =>
        ['squash-series', 'milk-shake-series', 'matcha-series'].includes(
          p.category_slug
        )
      )
      .slice(0, 5);
    if (nonCoffee.length > 0) {
      return `Kalau mau minuman **non-coffee yang segar**, Sobat Kopi rekomendasikan:\n${nonCoffee
        .map(
          (p) =>
            `- **${p.name}** (${formatRupiahPlain(p.price)}) — ${p.category_name}`
        )
        .join('\n')}\n\nCocok banget diminum dingin siang-siang!`;
    }
  }

  if (q.includes('10') || q.includes('murah') || q.includes('hemat') || q.includes('harga')) {
    const affordable = [...available]
      .sort((a, b) => a.price - b.price)
      .slice(0, 5);
    if (affordable.length > 0) {
      return `Harga menu di **JahisCoffee** ramah banget di kantong, mulai **Rp 9.000 – Rp 20.000** aja! Ini beberapa menu hemat favorit:\n${affordable
        .map((p) => `- **${p.name}** — **${formatRupiahPlain(p.price)}**`)
        .join('\n')}`;
    }
  }

  const picks = (favorites.length > 0 ? favorites : available).slice(0, 4);
  if (picks.length > 0) {
    return `Halo dari **Sobat Kopi Jahis**! ☕✨\n\nBerikut rekomendasi menu favorit yang sedang **tersedia** hari ini:\n${picks
      .map(
        (p) =>
          `- **${p.name}** (${formatRupiahPlain(p.price)}) — ${p.description || p.category_name}`
      )
      .join('\n')}\n\nMau yang lebih manis creamy atau kopi yang lebih strong? Ceritain aja seleramu!`;
  }

  return 'Halo! Selamat datang di **JahisCoffee — Terangi Jalanmu** ☕✨ Silakan jelajahi halaman **Menu** kami untuk melihat pilihan kopi arabika, matcha, milkshake, dan squash segar mulai Rp 9.000!';
}

export async function getAiHealth(_req, res) {
  const [{ dbConnected, products }, chatbotPing, forecastPing] =
    await Promise.all([
      fetchLiveDbMenuAndSales(),
      fetch(`${env.chatbotApiUrl}/health`, {
        signal: AbortSignal.timeout(8000),
      })
        .then((r) => r.ok)
        .catch(() => false),
      fetch(`${env.forecastApiUrl}/health`, {
        signal: AbortSignal.timeout(8000),
      })
        .then((r) => r.ok)
        .catch(() => false),
    ]);

  return res.json({
    success: true,
    data: {
      chatbot_upstream: chatbotPing ? 'online' : 'fallback_local',
      forecast_upstream: forecastPing ? 'online' : 'fallback_local',
      db_synced: dbConnected,
      available_menus_count: products.filter((p) => p.is_available).length,
    },
  });
}

export async function chatWithBarista(req, res) {
  const { message, history } = req.body;
  const [{ dbConnected, products, recentSales }, storeStatus] =
    await Promise.all([fetchLiveDbMenuAndSales(), getStoreStatusData()]);

  const dbContextHistory = buildDbContextMessages(
    products,
    recentSales,
    storeStatus
  );
  const cleanUserHistory = (history || [])
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.content }));

  try {
    const upstreamRes = await fetch(`${env.chatbotApiUrl}/chat`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        history: [...dbContextHistory, ...cleanUserHistory],
      }),
      signal: AbortSignal.timeout(32000),
    });

    const upstreamData = await upstreamRes.json().catch(() => ({}));
    if (!upstreamRes.ok || !upstreamData?.reply) {
      throw new Error(upstreamData?.message || 'Upstream chatbot unavailable');
    }

    return res.json({
      success: true,
      data: {
        reply: upstreamData.reply,
        source: 'sobat-kopi-ai',
        db_synced: dbConnected,
      },
    });
  } catch {
    // Fallback cerdas berbasis katalog PostgreSQL lokal bila koneksi internet ke Vercel terputus
    const fallbackReply = buildLocalFallbackChatReply(message, products);
    return res.json({
      success: true,
      data: {
        reply: fallbackReply,
        source: 'local-db-assistant',
        db_synced: dbConnected,
      },
    });
  }
}

function buildLocalFallbackForecast(days, products, recentSales) {
  const salesByProd = new Map(recentSales.map((s) => [s.product_id, s]));
  const baseMenus = (
    products.filter((p) => p.is_favorite).length >= 5
      ? products.filter((p) => p.is_favorite)
      : products
  ).slice(0, 6);

  const today = new Date();
  const daily_forecast = [];
  const totalsMap = new Map();

  for (let d = 0; d < days; d += 1) {
    const dt = new Date(today.getTime() + (d + 1) * 86400000);
    const dateStr = dt.toISOString().slice(0, 10);
    const isWeekend = dt.getUTCDay() === 0 || dt.getUTCDay() === 6;

    baseMenus.forEach((prod, idx) => {
      const actual30d = salesByProd.get(prod.id)?.qty_sold || 0;
      const baseDaily =
        actual30d > 0
          ? Math.max(8, Math.round(actual30d / 30))
          : Math.max(12, 36 - idx * 4);
      const predictedQty = Math.round(baseDaily * (isWeekend ? 1.25 : 1));
      const catLabel = ['matcha-series', 'milk-shake-series', 'squash-series'].includes(
        prod.category_slug
      )
        ? 'Non-Coffee'
        : 'Coffee';

      daily_forecast.push({
        date: dateStr,
        menu_name: prod.name,
        category: catLabel,
        predicted_qty: predictedQty,
      });

      totalsMap.set(prod.name, {
        menu_name: prod.name,
        category: catLabel,
        total_predicted_qty:
          (totalsMap.get(prod.name)?.total_predicted_qty || 0) + predictedQty,
      });
    });
  }

  const menu_ranking = Array.from(totalsMap.values()).sort(
    (a, b) => b.total_predicted_qty - a.total_predicted_qty
  );

  return {
    model_used: 'Local DB Trend Estimator',
    forecast_horizon_days: days,
    menu_ranking,
    daily_forecast,
  };
}

export async function getSalesForecast(req, res) {
  const days = Number(req.query.days || 7);
  const { dbConnected, products, recentSales } =
    await fetchLiveDbMenuAndSales();

  let rawForecast = null;
  let source = 'forecast-ai';

  try {
    const upstreamRes = await fetch(
      `${env.forecastApiUrl}/forecast?days=${days}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(18000),
      }
    );
    const upstreamData = await upstreamRes.json().catch(() => null);
    if (!upstreamRes.ok || !upstreamData?.menu_ranking) {
      throw new Error('Upstream forecast error');
    }
    rawForecast = upstreamData;
  } catch {
    source = 'local-db-fallback';
    rawForecast = buildLocalFallbackForecast(days, products, recentSales);
  }

  const salesByProductId = new Map(recentSales.map((s) => [s.product_id, s]));

  // Sinkronkan setiap item prediksi AI dengan harga, ketersediaan stok, & realisasi penjualan di PostgreSQL lokal
  const enrichedRanking = (rawForecast.menu_ranking || []).map((item) => {
    const matchedProduct = matchForecastMenuToProduct(item.menu_name, products);
    const actualRecord = matchedProduct
      ? salesByProductId.get(matchedProduct.id)
      : null;
    const unitPrice = matchedProduct ? matchedProduct.price : 15000;
    const predictedRevenue =
      Number(item.total_predicted_qty || 0) * Number(unitPrice);

    return {
      ...item,
      product_id: matchedProduct?.id || null,
      slug: matchedProduct?.slug || null,
      display_name: matchedProduct?.name || item.menu_name,
      db_category_name: matchedProduct?.category_name || item.category,
      unit_price: unitPrice,
      is_available: matchedProduct ? matchedProduct.is_available : true,
      image_url: matchedProduct?.image_url || null,
      predicted_revenue: predictedRevenue,
      actual_sold_30d: actualRecord?.qty_sold || 0,
      actual_revenue_30d: actualRecord?.revenue || 0,
    };
  });

  const enrichedDaily = (rawForecast.daily_forecast || []).map((row) => {
    const matchedProduct = matchForecastMenuToProduct(row.menu_name, products);
    const unitPrice = matchedProduct ? matchedProduct.price : 15000;
    return {
      ...row,
      display_name: matchedProduct?.name || row.menu_name,
      unit_price: unitPrice,
      predicted_revenue: Number(row.predicted_qty || 0) * Number(unitPrice),
      is_available: matchedProduct ? matchedProduct.is_available : true,
    };
  });

  const totalPredictedRevenue = enrichedRanking.reduce(
    (sum, item) => sum + item.predicted_revenue,
    0
  );
  const totalActualSold30d = recentSales.reduce(
    (sum, s) => sum + Number(s.qty_sold || 0),
    0
  );
  const totalActualRevenue30d = recentSales.reduce(
    (sum, s) => sum + Number(s.revenue || 0),
    0
  );

  return res.json({
    success: true,
    data: {
      source,
      db_synced: dbConnected,
      model_used: rawForecast.model_used,
      forecast_horizon_days: rawForecast.forecast_horizon_days || days,
      total_predicted_revenue: totalPredictedRevenue,
      menu_ranking: enrichedRanking,
      daily_forecast: enrichedDaily,
      actual_db_30d: {
        total_cups_sold: totalActualSold30d,
        total_revenue: totalActualRevenue30d,
        top_actual_menus: recentSales.slice(0, 5),
      },
    },
  });
}
