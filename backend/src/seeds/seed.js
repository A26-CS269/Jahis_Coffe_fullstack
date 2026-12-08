import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import { pool, withTransaction } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_MENU_IMAGES_DIR = path.resolve(
  __dirname,
  '../../../frontend/public/images/menu'
);

function resolveSeedImageUrl(slug) {
  const extensions = ['webp', 'jpg', 'jpeg', 'png', 'svg'];
  for (const ext of extensions) {
    const candidate = path.join(FRONTEND_MENU_IMAGES_DIR, `${slug}.${ext}`);
    if (fs.existsSync(candidate)) {
      return `/images/menu/${slug}.${ext}`;
    }
  }
  return `/images/menu/${slug}.svg`;
}

const CATEGORIES = [
  { name: 'Black', slug: 'black', sort_order: 1 },
  { name: 'White', slug: 'white', sort_order: 2 },
  { name: 'Milk Based Coffee', slug: 'milk-based-coffee', sort_order: 3 },
  { name: 'Matcha Series', slug: 'matcha-series', sort_order: 4 },
  { name: 'Milk Shake Series', slug: 'milk-shake-series', sort_order: 5 },
  { name: 'Squash Series', slug: 'squash-series', sort_order: 6 },
];

const PRODUCTS = [
  // Black
  {
    categorySlug: 'black',
    name: 'Espresso',
    slug: 'espresso',
    description: 'Ekstraksi kopi arabika pilihan dengan crema tebal dan aroma kuat.',
    price: 9000,
    is_favorite: false,
  },
  {
    categorySlug: 'black',
    name: 'Americano',
    slug: 'americano',
    description: 'Espresso disajikan dengan air mineral dingin atau hangat (Hot/Ice).',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'black',
    name: 'Long Black',
    slug: 'long-black',
    description: 'Double shot espresso di atas air untuk rasa kopi lebih bold (Hot/Ice).',
    price: 14000,
    is_favorite: false,
  },

  // White
  {
    categorySlug: 'white',
    name: 'Cappuccino',
    slug: 'cappuccino',
    description: 'Perpaduan seimbang espresso, susu segar, dan microfoam lembut (Hot/Ice).',
    price: 15000,
    is_favorite: true,
  },
  {
    categorySlug: 'white',
    name: 'Coffee Latte',
    slug: 'coffee-latte',
    description: 'Espresso berpadu susu segar creamy dengan tekstur halus (Hot/Ice).',
    price: 15000,
    is_favorite: false,
  },
  {
    categorySlug: 'white',
    name: 'Magic',
    slug: 'magic',
    description: 'Double ristretto khas Melbourne dengan rasio susu hangat yang intens.',
    price: 20000,
    is_favorite: false,
  },

  // Milk Based Coffee
  {
    categorySlug: 'milk-based-coffee',
    name: 'Supresso',
    slug: 'supresso',
    description: 'Racikan kopi susu signature JahisCoffee yang ringan dan nikmat (Hot/Ice).',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Citrus X Limon',
    slug: 'citrus-x-limon',
    description: 'Kombinasi segar espresso dengan perasan jeruk sitrus dan lemon.',
    price: 13000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Aren Latte',
    slug: 'aren-latte',
    description: 'Kopi susu favorit dengan gula aren asli yang manis dan legit (Hot/Ice).',
    price: 15000,
    is_favorite: true,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Creamy Aren Latte',
    slug: 'creamy-aren-latte',
    description: 'Aren latte dengan tambahan cream lembut untuk tekstur lebih rich (Hot/Ice).',
    price: 16000,
    is_favorite: true,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Caramel Latte',
    slug: 'caramel-latte',
    description: 'Espresso, susu segar, dan sirup karamel manis yang harum.',
    price: 16000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Pandan Latte',
    slug: 'pandan-latte',
    description: 'Aroma wangi pandan nusantara berpadu espresso dan susu creamy.',
    price: 16000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Vanilla Latte',
    slug: 'vanilla-latte',
    description: 'Sentuhan ekstrak vanila lembut dalam paduan espresso dan susu.',
    price: 16000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Spanish',
    slug: 'spanish',
    description: 'Racikan kopi susu ala Spanyol yang lebih manis dan bold (Hot/Ice).',
    price: 16000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Moccacino',
    slug: 'moccacino',
    description: 'Paduan nikmat cokelat pekat, espresso, dan susu segar (Hot/Ice).',
    price: 16000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Irish Latte',
    slug: 'irish-latte',
    description: 'Kopi susu dengan aroma irish cream khas tanpa alkohol.',
    price: 16000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Tiramisu Latte',
    slug: 'tiramisu-latte',
    description: 'Cita rasa dessert tiramisu klasik berpadu dengan kopi susu creamy.',
    price: 18000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Hazelnut Latte',
    slug: 'hazelnut-latte',
    description: 'Kopi susu dengan aroma kacang hazelnut panggang yang gurih.',
    price: 18000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Pistachio Latte',
    slug: 'pistachio-latte',
    description: 'Kopi susu dengan rasa pistachio nutty yang lembut dan elegan.',
    price: 18000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Salted Caramel Latte',
    slug: 'salted-caramel-latte',
    description: 'Perpaduan karamel manis dan sejumput garam laut gurih.',
    price: 18000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Butterscotch Latte',
    slug: 'butterscotch-latte',
    description: 'Perpaduan espresso, susu segar, dan sirup butterscotch karamel gurih.',
    price: 18000,
    is_favorite: true,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Sea Salt Latte',
    slug: 'sea-salt-latte',
    description: 'Espresso latte dengan lapisan sea salt cream gurih yang creamy.',
    price: 18000,
    is_favorite: true,
  },

  // Matcha Series
  {
    categorySlug: 'matcha-series',
    name: 'Matcha Latte',
    slug: 'matcha-latte',
    description: 'Matcha Jepang otentik berpadu susu segar creamy (Ice/Hot).',
    price: 15000,
    is_favorite: true,
  },
  {
    categorySlug: 'matcha-series',
    name: 'Pistachio Matcha',
    slug: 'pistachio-matcha',
    description: 'Matcha premium berpadu krim pistachio gurih yang memikat.',
    price: 16000,
    is_favorite: false,
  },
  {
    categorySlug: 'matcha-series',
    name: 'Matcha Strawberry',
    slug: 'matcha-strawberry',
    description: 'Lapisan selai stroberi segar, susu, dan matcha premium.',
    price: 16000,
    is_favorite: true,
  },
  {
    categorySlug: 'matcha-series',
    name: 'Matcha Berry Jam',
    slug: 'matcha-berry-jam',
    description: 'Kombinasi berry jam asam-manis dengan susu dan matcha pilihan.',
    price: 17000,
    is_favorite: false,
  },
  {
    categorySlug: 'matcha-series',
    name: 'Choco Matcha',
    slug: 'choco-matcha',
    description: 'Lapisan cokelat pekat berpadu susu segar dan matcha otentik.',
    price: 15000,
    is_favorite: false,
  },
  {
    categorySlug: 'matcha-series',
    name: 'Matcha Oat Latte',
    slug: 'matcha-oat-latte',
    description: 'Matcha ceremonial disajikan dengan oat milk yang ringan dan gurih.',
    price: 17000,
    is_favorite: false,
  },
  {
    categorySlug: 'matcha-series',
    name: 'Dirty Matcha',
    slug: 'dirty-matcha',
    description: 'Perpaduan matcha latte creamy dengan tambahan shot espresso bold.',
    price: 20000,
    is_favorite: true,
  },

  // Milk Shake Series
  {
    categorySlug: 'milk-shake-series',
    name: 'Chocolate',
    slug: 'chocolate',
    description: 'Milkshake cokelat pekat yang dingin, kental, dan menyegarkan.',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-shake-series',
    name: 'Taro',
    slug: 'taro',
    description: 'Milkshake rasa talas ungu manis dengan tekstur lembut dan creamy.',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-shake-series',
    name: 'Matcha',
    slug: 'matcha',
    description: 'Milkshake matcha dingin yang lembut dan manis pas.',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-shake-series',
    name: 'Red Velvet',
    slug: 'red-velvet',
    description: 'Milkshake red velvet klasik yang manis, creamy, dan memanjakan lidah.',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-shake-series',
    name: 'Oreo Cream',
    slug: 'oreo-cream',
    description: 'Susu kocok dingin berpadu remahan biskuit cokelat Oreo renyah.',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-shake-series',
    name: 'Avocado',
    slug: 'avocado',
    description: 'Milkshake rasa alpukat lembut yang segar dan creamy.',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-shake-series',
    name: 'Salted Caramel',
    slug: 'salted-caramel',
    description: 'Milkshake karamel gurih-manis dengan sentuhan sea salt.',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'milk-shake-series',
    name: 'Nira',
    slug: 'nira',
    description: 'Milkshake gula nira tradisional dengan rasa manis legit khas nusantara.',
    price: 10000,
    is_favorite: false,
  },

  // Squash Series
  {
    categorySlug: 'squash-series',
    name: 'Blue Ocean',
    slug: 'blue-ocean',
    description: 'Minuman soda biru segar dengan sensasi sitrus dingin.',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'squash-series',
    name: 'Lemon',
    slug: 'lemon',
    description: 'Soda dingin dengan kesegaran lemon asam manis pelepas dahaga.',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'squash-series',
    name: 'Markisa',
    slug: 'markisa',
    description: 'Soda segar dengan sirup buah markisa tropis yang harum.',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'squash-series',
    name: 'Sirsak',
    slug: 'sirsak',
    description: 'Soda dingin rasa buah sirsak segar yang asam-manis menyegarkan.',
    price: 10000,
    is_favorite: false,
  },
];

async function seed() {
  await withTransaction(async (client) => {
    const categoryMap = new Map();

    for (const cat of CATEGORIES) {
      const res = await client.query(
        `INSERT INTO categories (name, slug, sort_order)
         VALUES ($1, $2, $3)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order
         RETURNING id, slug`,
        [cat.name, cat.slug, cat.sort_order]
      );
      categoryMap.set(cat.slug, res.rows[0].id);
    }

    for (const prod of PRODUCTS) {
      const categoryId = categoryMap.get(prod.categorySlug);
      const imageUrl = resolveSeedImageUrl(prod.slug);
      await client.query(
        `INSERT INTO products (category_id, name, slug, description, price, image_url, is_favorite, is_available)
         VALUES ($1, $2, $3, $4, $5, $6, $7, true)
         ON CONFLICT (slug) DO UPDATE SET
           category_id = EXCLUDED.category_id,
           name = EXCLUDED.name,
           description = EXCLUDED.description,
           price = EXCLUDED.price,
           image_url = EXCLUDED.image_url,
           is_favorite = EXCLUDED.is_favorite,
           is_available = true`,
        [
          categoryId,
          prod.name,
          prod.slug,
          prod.description,
          prod.price,
          imageUrl,
          prod.is_favorite,
        ]
      );
    }

    // Pindahkan/nonaktifkan produk legacy agar kategori lama bisa dibersihkan tanpa error foreign key
    const milkShakeCatId = categoryMap.get('milk-shake-series');
    const squashCatId = categoryMap.get('squash-series');
    await client.query(
      `UPDATE products
       SET is_available = false,
           category_id = CASE
             WHEN slug = 'chocolate-milkshake' THEN $1::uuid
             WHEN slug = 'lychee-squash' THEN $2::uuid
             ELSE category_id
           END
       WHERE slug = ANY($3::varchar[])`,
      [milkShakeCatId, squashCatId, ['chocolate-milkshake', 'lychee-squash']]
    );

    // Hapus kategori legacy jika sudah tidak dipakai produk mana pun
    await client.query(
      `DELETE FROM categories c
       WHERE c.slug = ANY($1::varchar[])
         AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.id)`,
      [['black-white', 'milkshake-squash']]
    );

    const demoUsers = [
      {
        name: 'Pelanggan JahisCoffee',
        email: 'pelanggan@kopikita.id',
        pass: 'kopikita123',
        role: 'customer',
      },
      {
        name: 'Kasir JahisCoffee',
        email: 'kasir@kopikita.id',
        pass: 'kasir123',
        role: 'cashier',
      },
      {
        name: 'Admin JahisCoffee',
        email: 'admin@kopikita.id',
        pass: 'admin123',
        role: 'admin',
      },
    ];

    for (const u of demoUsers) {
      const hash = await bcrypt.hash(u.pass, 12);
      await client.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO NOTHING`,
        [u.name, u.email, hash, u.role]
      );
    }
  });

  console.log('Seed data JahisCoffee (41 menu) berhasil dijalankan.');
  await pool.end();
}

seed().catch((err) => {
  console.error('Gagal menjalankan seed:', err);
  process.exit(1);
});
