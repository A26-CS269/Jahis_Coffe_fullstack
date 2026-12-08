import { query } from '../config/db.js';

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
    SELECT
      p.id,
      p.name,
      p.slug,
      p.description,
      p.price,
      p.image_url,
      p.is_favorite,
      p.is_available,
      c.id AS category_id,
      c.name AS category_name,
      c.slug AS category_slug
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
     RETURNING id, name, slug, is_available`,
    [is_available, id]
  );

  if (result.rowCount === 0) {
    return res.status(404).json({
      success: false,
      message: 'Produk tidak ditemukan',
    });
  }

  return res.json({
    success: true,
    message: is_available ? 'Menu ditandai tersedia' : 'Menu ditandai habis',
    data: result.rows[0],
  });
}

export async function createProduct(req, res) {
  const { category_id, name, slug, description, price, image_url, is_favorite, is_available } = req.body;

  try {
    const result = await query(
      `INSERT INTO products (category_id, name, slug, description, price, image_url, is_favorite, is_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [category_id, name, slug, description || '', price, image_url || null, is_favorite, is_available]
    );
    return res.status(201).json({ success: true, message: 'Menu baru berhasil ditambahkan', data: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') throw Object.assign(new Error('Nama slug menu sudah digunakan'), { statusCode: 409 });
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
    image_url: req.body.image_url,
    is_favorite: req.body.is_favorite,
    is_available: req.body.is_available,
  };
  const entries = Object.entries(fields).filter(([, value]) => value !== undefined);
  if (entries.length === 0) return res.status(400).json({ success: false, message: 'Tidak ada data menu yang diperbarui' });

  const setClause = entries.map(([key], index) => `${key} = $${index + 1}`).join(', ');
  const values = entries.map(([, value]) => value);

  try {
    const result = await query(
      `UPDATE products SET ${setClause}, updated_at = now() WHERE id = $${values.length + 1} RETURNING *`,
      [...values, req.params.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'Menu tidak ditemukan' });
    return res.json({ success: true, message: 'Menu berhasil diperbarui', data: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') throw Object.assign(new Error('Nama slug menu sudah digunakan'), { statusCode: 409 });
    throw error;
  }
}

export async function deleteProduct(req, res) {
  try {
    const result = await query('DELETE FROM products WHERE id = $1 RETURNING id, name', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'Menu tidak ditemukan' });
    return res.json({ success: true, message: 'Menu berhasil dihapus', data: result.rows[0] });
  } catch (error) {
    if (error.code === '23503') {
      throw Object.assign(new Error('Menu sudah memiliki riwayat pesanan dan tidak dapat dihapus'), { statusCode: 409 });
    }
    throw error;
  }
}
