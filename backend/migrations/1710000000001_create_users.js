export const shorthands = undefined;

export function up(pgm) {
  pgm.createExtension('pgcrypto', { ifNotExists: true });

  pgm.createType('user_role', ['customer', 'cashier', 'admin']);

  pgm.createTable('users', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    name: { type: 'varchar(120)', notNull: true },
    email: { type: 'varchar(180)', notNull: true, unique: true },
    password_hash: { type: 'text', notNull: true },
    role: { type: 'user_role', notNull: true, default: 'customer' },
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

  pgm.createIndex('users', 'email');
}

export function down(pgm) {
  pgm.dropTable('users');
  pgm.dropType('user_role');
}
