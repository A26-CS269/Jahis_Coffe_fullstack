export const shorthands = undefined;

export function up(pgm) {
  pgm.createTable('categories', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    name: { type: 'varchar(80)', notNull: true, unique: true },
    slug: { type: 'varchar(80)', notNull: true, unique: true },
    sort_order: { type: 'integer', notNull: true, default: 0 },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  pgm.createTable('products', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    category_id: {
      type: 'uuid',
      notNull: true,
      references: 'categories(id)',
      onDelete: 'RESTRICT',
    },
    name: { type: 'varchar(140)', notNull: true },
    slug: { type: 'varchar(140)', notNull: true, unique: true },
    description: { type: 'text', default: '' },
    price: { type: 'integer', notNull: true, check: 'price >= 0' },
    image_url: { type: 'text', default: null },
    is_favorite: { type: 'boolean', notNull: true, default: false },
    is_available: { type: 'boolean', notNull: true, default: true },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
    updated_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  pgm.createIndex('products', 'category_id');
  pgm.createIndex('products', 'is_favorite');
}

export function down(pgm) {
  pgm.dropTable('products');
  pgm.dropTable('categories');
}
