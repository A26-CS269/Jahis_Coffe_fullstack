import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  deleteUploadedMedia,
  extToMimeType,
  getAppSetting,
  saveUploadedMedia,
  setAppSetting,
} from '../config/appStorage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');
const CAFE_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'cafe');
const STORE_STATUS_FILE = path.join(UPLOADS_ROOT, 'store-status.json');
const STORE_STATUS_KEY = 'store_status';
const CAFE_GALLERY_KEY = 'cafe_gallery';
const MAX_CAFE_PHOTO_BYTES = 2.5 * 1024 * 1024;
const MAX_GALLERY_ITEMS = 30;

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

function detectImageExtension(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'webp';
  }
  return null;
}

async function readCafeGalleryList() {
  try {
    const saved = await getAppSetting(CAFE_GALLERY_KEY);
    if (!Array.isArray(saved)) return [];
    return saved.filter((item) => item && item.id && item.image_url);
  } catch {
    return [];
  }
}

export async function getCafeGallery(_req, res) {
  const photos = await readCafeGalleryList();
  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    data: photos,
  });
}

export async function addCafeGalleryPhoto(req, res) {
  const { data_url, image_url, caption, tag, is_featured } = req.body;
  if (!data_url && !image_url) {
    return res.status(400).json({
      success: false,
      message: 'Pilih file foto kafe atau masukkan link URL gambar.',
    });
  }

  const currentList = await readCafeGalleryList();
  if (currentList.length >= MAX_GALLERY_ITEMS) {
    return res.status(400).json({
      success: false,
      message: `Galeri kafe maksimal memuat ${MAX_GALLERY_ITEMS} foto. Hapus salah satu foto lama terlebih dahulu.`,
    });
  }

  let finalImageUrl = '';
  let mediaKey = null;

  if (data_url) {
    const commaIdx = data_url.indexOf(',');
    const base64Data = commaIdx !== -1 ? data_url.slice(commaIdx + 1) : '';
    const buffer = Buffer.from(base64Data, 'base64');

    if (!buffer.length || buffer.length > MAX_CAFE_PHOTO_BYTES) {
      throw Object.assign(
        new Error('Ukuran foto kafe tidak valid atau melebihi 2,5 MB.'),
        { statusCode: 400 }
      );
    }

    const ext = detectImageExtension(buffer);
    if (!ext) {
      throw Object.assign(
        new Error(
          'File foto rusak atau format tidak didukung (gunakan JPG, PNG, atau WebP).'
        ),
        { statusCode: 400 }
      );
    }

    const fileName = `jahis-cafe-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
    mediaKey = `cafe/${fileName}`;

    await saveUploadedMedia({
      mediaKey,
      mimeType: extToMimeType(ext),
      buffer,
    });

    await fs
      .mkdir(CAFE_UPLOADS_DIR, { recursive: true })
      .then(() => fs.writeFile(path.join(CAFE_UPLOADS_DIR, fileName), buffer))
      .catch(() => {});

    finalImageUrl = `/api/uploads/cafe/${fileName}`;
  } else {
    finalImageUrl = image_url.trim();
  }

  const makeFeatured = Boolean(is_featured) || currentList.length === 0;
  const newItem = {
    id: `cafe-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    image_url: finalImageUrl,
    media_key: mediaKey,
    caption: (caption || '').trim(),
    tag: (tag || 'Suasana Kafe').trim() || 'Suasana Kafe',
    is_featured: makeFeatured,
    created_at: new Date().toISOString(),
  };

  const normalizedExisting = makeFeatured
    ? currentList.map((item) => ({ ...item, is_featured: false }))
    : currentList;

  const nextList = makeFeatured
    ? [newItem, ...normalizedExisting]
    : [...normalizedExisting, newItem];

  await setAppSetting(CAFE_GALLERY_KEY, nextList);

  res.setHeader('Cache-Control', 'no-store');
  return res.status(201).json({
    success: true,
    message: 'Foto suasana kafe berhasil ditambahkan ke Tentang Jahis!',
    data: nextList,
  });
}

export async function updateCafeGalleryPhoto(req, res) {
  const { photoId } = req.params;
  const { caption, tag, is_featured } = req.body;

  const currentList = await readCafeGalleryList();
  const targetIdx = currentList.findIndex((item) => item.id === photoId);
  if (targetIdx === -1) {
    return res.status(404).json({
      success: false,
      message: 'Foto galeri tidak ditemukan.',
    });
  }

  let nextList = currentList.map((item) => {
    if (item.id !== photoId) {
      return is_featured === true ? { ...item, is_featured: false } : item;
    }
    return {
      ...item,
      ...(caption !== undefined ? { caption: (caption || '').trim() } : {}),
      ...(tag !== undefined
        ? { tag: (tag || 'Suasana Kafe').trim() || 'Suasana Kafe' }
        : {}),
      ...(is_featured !== undefined ? { is_featured: Boolean(is_featured) } : {}),
    };
  });

  if (is_featured === true) {
    const featuredItem = nextList.find((item) => item.id === photoId);
    nextList = [
      featuredItem,
      ...nextList.filter((item) => item.id !== photoId),
    ];
  }

  await setAppSetting(CAFE_GALLERY_KEY, nextList);

  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    message: 'Detail foto kafe berhasil diperbarui',
    data: nextList,
  });
}

export async function deleteCafeGalleryPhoto(req, res) {
  const { photoId } = req.params;
  const currentList = await readCafeGalleryList();
  const target = currentList.find((item) => item.id === photoId);
  if (!target) {
    return res.status(404).json({
      success: false,
      message: 'Foto galeri tidak ditemukan.',
    });
  }

  if (target.media_key) {
    await deleteUploadedMedia(target.media_key).catch(() => {});
    const safeFile = path.basename(target.media_key);
    await fs.unlink(path.join(CAFE_UPLOADS_DIR, safeFile)).catch(() => {});
  }

  const remaining = currentList.filter((item) => item.id !== photoId);
  if (remaining.length > 0 && !remaining.some((item) => item.is_featured)) {
    remaining[0] = { ...remaining[0], is_featured: true };
  }

  await setAppSetting(CAFE_GALLERY_KEY, remaining);

  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    message: 'Foto kafe dihapus dari galeri',
    data: remaining,
  });
}
