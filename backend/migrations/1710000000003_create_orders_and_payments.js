export const shorthands = undefined;

export function up(pgm) {
  pgm.createType('order_status', [
    'pending_payment',
    'preparing',
    'ready',
    'completed',
    'cancelled',
  ]);

  pgm.createType('payment_method', ['qris', 'cashier']);
  pgm.createType('payment_status', [
    'pending',
    'settlement',
    'expire',
    'cancel',
    'deny',
    'failure',
  ]);

  pgm.createTable('orders', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    order_code: { type: 'varchar(64)', notNull: true, unique: true },
    user_id: {
      type: 'uuid',
      references: 'users(id)',
      onDelete: 'SET NULL',
    },
    customer_name: { type: 'varchar(120)', notNull: true },
    table_number: { type: 'varchar(24)', notNull: true },
    notes: { type: 'text', default: '' },
    total_amount: { type: 'integer', notNull: true, check: 'total_amount >= 0' },
    status: {
      type: 'order_status',
      notNull: true,
      default: 'pending_payment',
    },
    payment_method: {
      type: 'payment_method',
      notNull: true,
      default: 'qris',
    },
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

  pgm.createTable('order_items', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    order_id: {
      type: 'uuid',
      notNull: true,
      references: 'orders(id)',
      onDelete: 'CASCADE',
    },
    product_id: {
      type: 'uuid',
      notNull: true,
      references: 'products(id)',
      onDelete: 'RESTRICT',
    },
    product_name: { type: 'varchar(140)', notNull: true },
    unit_price: { type: 'integer', notNull: true },
    quantity: { type: 'integer', notNull: true, check: 'quantity > 0' },
    subtotal: { type: 'integer', notNull: true, check: 'subtotal >= 0' },
  });

  pgm.createTable('payments', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    order_id: {
      type: 'uuid',
      notNull: true,
      unique: true,
      references: 'orders(id)',
      onDelete: 'CASCADE',
    },
    midtrans_order_id: { type: 'varchar(64)', notNull: true, unique: true },
    snap_token: { type: 'text' },
    snap_redirect_url: { type: 'text' },
    transaction_id: { type: 'varchar(120)' },
    payment_type: { type: 'varchar(40)', default: 'qris' },
    gross_amount: { type: 'integer', notNull: true },
    status: { type: 'payment_status', notNull: true, default: 'pending' },
    raw_notification: { type: 'jsonb' },
    paid_at: { type: 'timestamptz' },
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

  pgm.createIndex('orders', 'user_id');
  pgm.createIndex('orders', 'status');
  pgm.createIndex('order_items', 'order_id');
  pgm.createIndex('payments', 'midtrans_order_id');
}

export function down(pgm) {
  pgm.dropTable('payments');
  pgm.dropTable('order_items');
  pgm.dropTable('orders');
  pgm.dropType('payment_status');
  pgm.dropType('payment_method');
  pgm.dropType('order_status');
}
