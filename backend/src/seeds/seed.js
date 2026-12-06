import bcrypt from 'bcrypt';
import { pool, withTransaction } from '../config/db.js';

const CATEGORIES = [
  { name: 'Black & White', slug: 'black-white', sort_order: 1 },
  { name: 'Milk Based Coffee', slug: 'milk-based-coffee', sort_order: 2 },
  { name: 'Matcha Series', slug: 'matcha-series', sort_order: 3 },
  { name: 'Milkshake & Squash', slug: 'milkshake-squash', sort_order: 4 },
];

const PRODUCTS = [
  {
    categorySlug: 'black-white',
    name: 'Espresso',
    slug: 'espresso',
    description: 'Ekstraksi kopi arabika pilihan dengan crema tebal dan aroma kuat.',
    price: 9000,
    is_favorite: false,
  },
  {
    categorySlug: 'black-white',
    name: 'Americano',
    slug: 'americano',
    description: 'Espresso disajikan dengan air mineral dingin atau hangat yang menyegarkan.',
    price: 10000,
    is_favorite: false,
  },
  {
    categorySlug: 'black-white',
    name: 'Long Black',
    slug: 'long-black',
    description: 'Double shot espresso di atas air panas untuk rasa kopi yang lebih bold.',
    price: 14000,
    is_favorite: false,
  },
  {
    categorySlug: 'black-white',
    name: 'Cappuccino',
    slug: 'cappuccino',
    description: 'Perpaduan seimbang espresso, susu segar, dan microfoam lembut.',
    price: 15000,
    is_favorite: true,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Aren Latte',
    slug: 'aren-latte',
    description: 'Kopi susu favorit dengan gula aren asli yang manis dan legit.',
    price: 15000,
    is_favorite: true,
  },
  {
    categorySlug: 'milk-based-coffee',
    name: 'Creamy Aren Latte',
    slug: 'creamy-aren-latte',
    description: 'Aren latte dengan tambahan cream lembut untuk tekstur lebih rich.',
    price: 16000,
    is_favorite: true,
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
    categorySlug: 'matcha-series',
    name: 'Matcha Latte',
    slug: 'matcha-latte',
    description: 'Matcha Jepang otentik berpadu dengan susu segar yang creamy.',
    price: 15000,
    is_favorite: true,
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
    categorySlug: 'milkshake-squash',
    name: 'Chocolate Milkshake',
    slug: 'chocolate-milkshake',
    description: 'Milkshake cokelat pekat yang dingin dan memanjakan lidah.',
    price: 16000,
    is_favorite: false,
  },
  {
    categorySlug: 'milkshake-squash',
    name: 'Lychee Squash',
    slug: 'lychee-squash',
    description: 'Soda segar dengan sirup leci dan buah leci asli.',
    price: 14000,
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
      const imageUrl = `/images/menu/${prod.slug}.svg`;
      await client.query(
        `INSERT INTO products (category_id, name, slug, description, price, image_url, is_favorite, is_available)
         VALUES ($1, $2, $3, $4, $5, $6, $7, true)
         ON CONFLICT (slug) DO UPDATE SET
           category_id = EXCLUDED.category_id,
           name = EXCLUDED.name,
           description = EXCLUDED.description,
           price = EXCLUDED.price,
           image_url = EXCLUDED.image_url,
           is_favorite = EXCLUDED.is_favorite`,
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

    const demoUsers = [
      {
        name: 'Pelanggan KopiKita',
        email: 'pelanggan@kopikita.id',
        pass: 'kopikita123',
        role: 'customer',
      },
      {
        name: 'Kasir KopiKita',
        email: 'kasir@kopikita.id',
        pass: 'kasir123',
        role: 'cashier',
      },
      {
        name: 'Admin KopiKita',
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

  console.log('Seed data KopiKita berhasil dijalankan.');
  await pool.end();
}

seed().catch((err) => {
  console.error('Gagal menjalankan seed:', err);
  process.exit(1);
});
