import { query } from './db.js';

let initTablesPromise = null;

export function ensureStorageTables() {
  if (!initTablesPromise) {
    initTablesPromise = (async () => {
      await query(`
        CREATE TABLE IF NOT EXISTS uploaded_media (
          media_key VARCHAR(200) PRIMARY KEY,
          mime_type VARCHAR(64) NOT NULL,
          content BYTEA NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `);

      await query(`
        CREATE TABLE IF NOT EXISTS app_settings (
          setting_key VARCHAR(100) PRIMARY KEY,
          setting_value JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `);
    })().catch((err) => {
      initTablesPromise = null;
      throw err;
    });
  }
  return initTablesPromise;
}

export function extToMimeType(ext) {
  const clean = String(ext || '').toLowerCase();
  if (clean === 'png') return 'image/png';
  if (clean === 'webp') return 'image/webp';
  return 'image/jpeg';
}

export async function saveUploadedMedia({ mediaKey, mimeType, buffer }) {
  await ensureStorageTables();
  await query(
    `INSERT INTO uploaded_media (media_key, mime_type, content, created_at)
     VALUES ($1, $2, $3, now())
     ON CONFLICT (media_key) DO UPDATE SET
       mime_type = EXCLUDED.mime_type,
       content = EXCLUDED.content,
       created_at = now()`,
    [mediaKey, mimeType, buffer]
  );
}

export async function getUploadedMedia(mediaKey) {
  await ensureStorageTables();
  const res = await query(
    'SELECT mime_type, content FROM uploaded_media WHERE media_key = $1',
    [mediaKey]
  );
  return res.rows[0] || null;
}

export async function hasUploadedMedia(mediaKey) {
  await ensureStorageTables();
  const res = await query(
    'SELECT 1 FROM uploaded_media WHERE media_key = $1 LIMIT 1',
    [mediaKey]
  );
  return res.rowCount > 0;
}

export async function deleteUploadedMedia(mediaKey) {
  await ensureStorageTables();
  await query('DELETE FROM uploaded_media WHERE media_key = $1', [mediaKey]);
}

export async function getAppSetting(settingKey) {
  await ensureStorageTables();
  const res = await query(
    'SELECT setting_value FROM app_settings WHERE setting_key = $1',
    [settingKey]
  );
  return res.rows[0]?.setting_value ?? null;
}

export async function setAppSetting(settingKey, value) {
  await ensureStorageTables();
  await query(
    `INSERT INTO app_settings (setting_key, setting_value, updated_at)
     VALUES ($1, $2::jsonb, now())
     ON CONFLICT (setting_key) DO UPDATE SET
       setting_value = EXCLUDED.setting_value,
       updated_at = now()`,
    [settingKey, JSON.stringify(value)]
  );
}
