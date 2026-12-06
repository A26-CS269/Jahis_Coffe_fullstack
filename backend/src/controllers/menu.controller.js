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
