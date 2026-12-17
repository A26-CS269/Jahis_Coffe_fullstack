import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAppSetting, setAppSetting } from '../config/appStorage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');
const STORE_STATUS_FILE = path.join(UPLOADS_ROOT, 'store-status.json');
const STORE_STATUS_KEY = 'store_status';

const REGULAR_OPEN_TIME = '07:00';
const REGULAR_CLOSE_TIME = '17:00';
const REGULAR_OPEN_MINUTES = 7 * 60;
const REGULAR_CLOSE_MINUTES = 17 * 60;

function getJakartaClockMinutes() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());

  const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0);
  return {
    timeWib: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    totalMinutes: hour * 60 + minute,
  };
}

async function readSavedStoreConfig() {
  const validModes = ['auto', 'open', 'prayer_break', 'closed'];
  try {
    let parsed = await getAppSetting(STORE_STATUS_KEY);
    if (!parsed) {
      const raw = await fs.readFile(STORE_STATUS_FILE, 'utf8');
      parsed = JSON.parse(raw);
    }
    return {
      mode: validModes.includes(parsed?.mode) ? parsed.mode : 'auto',
      custom_note: typeof parsed?.custom_note === 'string' ? parsed.custom_note : '',
      updated_at: parsed?.updated_at || null,
      updated_by: parsed?.updated_by || null,
    };
  } catch {
    return {
      mode: 'auto',
      custom_note: '',
      updated_at: null,
      updated_by: null,
    };
  }
}

export async function getStoreStatusData() {
  const saved = await readSavedStoreConfig();
  const { timeWib, totalMinutes } = getJakartaClockMinutes();
  const withinRegularHours =
    totalMinutes >= REGULAR_OPEN_MINUTES &&
    totalMinutes < REGULAR_CLOSE_MINUTES;

  let effectiveStatus = 'open';
  let statusTitle = 'Sedang Buka';
  let statusMessage =
    'JahisCoffee sedang buka dan siap meracik pesananmu (Jam reguler 07.00–17.00 WIB).';

  if (saved.mode === 'prayer_break') {
    effectiveStatus = 'prayer_break';
    statusTitle = 'Kasir & Barista Sedang Sholat';
    statusMessage =
      'Kasir/barista sedang istirahat menunaikan ibadah sholat sebentar. Kamu tetap bisa memesan sekarang, mohon tunggu beberapa saat lagi hingga pesananmu diproses.';
  } else if (saved.mode === 'closed') {
    effectiveStatus = 'closed';
    statusTitle = 'Kafe Sedang Tutup';
    statusMessage =
      'Saat ini JahisCoffee sedang tutup. Kamu tetap dapat memesan lewat web sekarang, namun pesanan baru akan diproses saat kedai buka kembali.';
  } else if (saved.mode === 'open') {
    effectiveStatus = 'open';
    statusTitle = withinRegularHours
      ? 'Sedang Buka'
      : 'Sedang Buka (Jam Fleksibel / Malam)';
    statusMessage = withinRegularHours
      ? 'JahisCoffee sedang buka dan siap melayani pesananmu.'
      : 'JahisCoffee sedang buka di jam fleksibel/malam (misal masa ujian) dan siap melayani pesananmu!';
  } else {
    // mode === 'auto'
    if (withinRegularHours) {
      effectiveStatus = 'open';
      statusTitle = 'Sedang Buka';
      statusMessage =
        'JahisCoffee sedang buka sesuai jadwal reguler (07.00–17.00 WIB).';
    } else {
      effectiveStatus = 'closed';
      statusTitle = 'Kafe Sedang Tutup (Di Luar Jam Reguler)';
      statusMessage =
        'Jam buka formal JahisCoffee adalah 07.00–17.00 WIB (fleksibel saat masa ujian). Kamu tetap bisa memesan sekarang, namun pesanan akan diproses saat kedai buka kembali.';
    }
  }

  return {
    mode: saved.mode,
    effective_status: effectiveStatus,
    is_open: effectiveStatus === 'open',
    is_extended_hours: saved.mode === 'open' && !withinRegularHours,
    within_regular_hours: withinRegularHours,
    regular_hours_label: `${REGULAR_OPEN_TIME} – ${REGULAR_CLOSE_TIME} WIB (Fleksibel saat masa ujian)`,
    regular_open_time: REGULAR_OPEN_TIME,
    regular_close_time: REGULAR_CLOSE_TIME,
    current_time_wib: timeWib,
    title: statusTitle,
    message: statusMessage,
    custom_note: saved.custom_note || '',
    allow_online_order: true,
    updated_at: saved.updated_at,
    updated_by: saved.updated_by,
  };
}

export async function getStoreStatus(_req, res) {
  const data = await getStoreStatusData();
  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    data,
  });
}

export async function updateStoreStatus(req, res) {
  const { mode, custom_note } = req.body;

  const nextSaved = {
    mode,
    custom_note: (custom_note || '').trim(),
    updated_at: new Date().toISOString(),
    updated_by: req.user?.name || req.user?.email || 'Kasir',
  };

  await setAppSetting(STORE_STATUS_KEY, nextSaved);

  await fs
    .mkdir(UPLOADS_ROOT, { recursive: true })
    .then(() =>
      fs.writeFile(
        STORE_STATUS_FILE,
        JSON.stringify(nextSaved, null, 2),
        'utf8'
      )
    )
    .catch(() => {});

  const data = await getStoreStatusData();
  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    message: `Status kedai diperbarui menjadi: ${data.title}`,
    data,
  });
}
