import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extToMimeType, saveUploadedMedia } from '../config/appStorage.js';
import { query } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MENU_UPLOADS_DIR = path.resolve(__dirname, '../../uploads/menu');
const MAX_UPLOAD_BYTES = 2.5 * 1024 * 1024; // 2.5 MB

const PRODUCT_SELECT_FIELDS = `
  p.id,
  p.name,
  p.slug,
  p.description,
  p.price,
  p.image_url,
  p.is_favorite,
  p.is_available,
  p.created_at,
  p.updated_at,
  c.id AS category_id,
  c.name AS category_name,
  c.slug AS category_slug
`;

async function fetchProductWithCategory(id) {
  const result = await query(
    `SELECT ${PRODUCT_SELECT_FIELDS}
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE p.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

function detectImageExtension(buffer) {
  if (!buffer || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }

  // WebP: "RIFF" .... "WEBP"
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'webp';
  }

  return null;
}

export async function getCategories(_req, res) {
  const result = await query(
    'SELECT id, name, slug, sort_order FROM categories ORDER BY sort_order ASC, name ASC'
  );

  return res.json({
    success: true,
    data: result.rows,
  });
}

export async function getProducts(req, res) {
  const { category, search, favorite, include_unavailable } = req.query;
  const isStaff = req.user && ['cashier', 'admin'].includes(req.user.role);

  const conditions = [];
  const params = [];

  if (!(isStaff && include_unavailable === true)) {
    conditions.push('p.is_available = true');
  }

  if (category && category !== 'semua') {
    params.push(category);
    conditions.push(`c.slug = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length} OR c.name ILIKE $${params.length})`
    );
  }

  if (typeof favorite === 'boolean') {
    params.push(favorite);
    conditions.push(`p.is_favorite = $${params.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT ${PRODUCT_SELECT_FIELDS}
    FROM products p
    JOIN categories c ON c.id = p.category_id
    ${whereClause}
    ORDER BY p.is_favorite DESC, c.sort_order ASC, p.name ASC
  `;

  const result = await query(sql, params);

  return res.json({
    success: true,
    data: result.rows,
  });
}

export async function updateProductAvailability(req, res) {
  const { id } = req.params;
  const { is_available } = req.body;

  const result = await query(
    `UPDATE products
     SET is_available = $1, updated_at = now()
     WHERE id = $2
     RETURNING id`,
    [is_available, id]
  );

  if (result.rowCount === 0) {
    return res.status(404).json({
      success: false,
      message: 'Produk tidak ditemukan',
    });
  }

  const product = await fetchProductWithCategory(id);

  return res.json({
    success: true,
    message: is_available ? 'Menu ditandai tersedia' : 'Menu ditandai habis',
    data: product,
  });
}

export async function uploadProductImage(req, res) {
  const { data_url, slug } = req.body;
  const commaIdx = data_url.indexOf(',');
  const base64Data = commaIdx !== -1 ? data_url.slice(commaIdx + 1) : '';

  const buffer = Buffer.from(base64Data, 'base64');
  if (!buffer.length || buffer.length > MAX_UPLOAD_BYTES) {
    throw Object.assign(
      new Error('Ukuran foto tidak valid atau melebihi batas 2,5 MB.'),
      { statusCode: 400 }
    );
  }

  const ext = detectImageExtension(buffer);
  if (!ext) {
    throw Object.assign(
      new Error('File foto rusak atau format tidak didukung (gunakan JPG, PNG, atau WebP).'),
      { statusCode: 400 }
    );
  }

  const safePrefix =
    (slug || 'menu')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'menu';

  const uniqueSuffix = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const fileName = `${safePrefix}-${uniqueSuffix}.${ext}`;
  const mediaKey = `menu/${fileName}`;

  await saveUploadedMedia({
    mediaKey,
    mimeType: extToMimeType(ext),
    buffer,
  });

  // Salin ke folder lokal bila sistem file mendukung penulisan (mode dev lokal)
  await fs
    .mkdir(MENU_UPLOADS_DIR, { recursive: true })
    .then(() => fs.writeFile(path.join(MENU_UPLOADS_DIR, fileName), buffer))
    .catch(() => {});

  return res.status(201).json({
    success: true,
    message: 'Foto menu berhasil diunggah',
    data: {
      image_url: `/api/uploads/menu/${fileName}`,
    },
  });
}

export async function createProduct(req, res) {
  const {
    category_id,
    name,
    slug,
    description,
    price,
    image_url,
    is_favorite,
    is_available,
  } = req.body;

  try {
    const result = await query(
      `INSERT INTO products (category_id, name, slug, description, price, image_url, is_favorite, is_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        category_id,
        name,
        slug,
        description || '',
        price,
        image_url || null,
        Boolean(is_favorite),
        is_available !== false,
      ]
    );

    const created = await fetchProductWithCategory(result.rows[0].id);

    return res.status(201).json({
      success: true,
      message: `Menu "${created.name}" berhasil ditambahkan`,
      data: created,
    });
  } catch (error) {
    if (error.code === '23505') {
      throw Object.assign(
        new Error('Kode slug menu sudah digunakan. Silakan gunakan nama atau kode slug lain.'),
        { statusCode: 409 }
      );
    }
    if (error.code === '23503') {
      throw Object.assign(
        new Error('Kategori minuman yang dipilih tidak ditemukan.'),
        { statusCode: 400 }
      );
    }
    throw error;
  }
}

export async function updateProduct(req, res) {
  const fields = {
    category_id: req.body.category_id,
    name: req.body.name,
    slug: req.body.slug,
    description: req.body.description,
    price: req.body.price,
    image_url: req.body.image_url === '' ? null : req.body.image_url,
    is_favorite: req.body.is_favorite,
    is_available: req.body.is_available,
  };
  const entries = Object.entries(fields).filter(
    ([, value]) => value !== undefined
  );

  if (entries.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Tidak ada data menu yang diperbarui',
    });
  }

  const setClause = entries
    .map(([key], index) => `${key} = $${index + 1}`)
    .join(', ');
  const values = entries.map(([, value]) => value);

  try {
    const result = await query(
      `UPDATE products
       SET ${setClause}, updated_at = now()
       WHERE id = $${values.length + 1}
       RETURNING id`,
      [...values, req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Menu tidak ditemukan',
      });
    }

    const updated = await fetchProductWithCategory(req.params.id);

    return res.json({
      success: true,
      message: `Menu "${updated.name}" berhasil diperbarui`,
      data: updated,
    });
  } catch (error) {
    if (error.code === '23505') {
      throw Object.assign(
        new Error('Kode slug menu sudah digunakan. Silakan gunakan nama atau kode slug lain.'),
        { statusCode: 409 }
      );
    }
    if (error.code === '23503') {
      throw Object.assign(
        new Error('Kategori minuman yang dipilih tidak ditemukan.'),
        { statusCode: 400 }
      );
    }
    throw error;
  }
}

export async function deleteProduct(req, res) {
  try {
    const result = await query(
      'DELETE FROM products WHERE id = $1 RETURNING id, name',
      [req.params.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Menu tidak ditemukan',
      });
    }
    return res.json({
      success: true,
      message: `Menu "${result.rows[0].name}" berhasil dihapus`,
      data: result.rows[0],
    });
  } catch (error) {
    if (error.code === '23503') {
      throw Object.assign(
        new Error(
          'Menu ini sudah memiliki riwayat transaksi sehingga tidak dapat dihapus permanen. Tandai sebagai Habis agar tidak tampil di pelanggan.'
        ),
        { statusCode: 409 }
      );
    }
    throw error;
  }
}
