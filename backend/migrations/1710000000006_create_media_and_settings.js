export const shorthands = undefined;

export function up(pgm) {
  pgm.createTable(
    'uploaded_media',
    {
      media_key: { type: 'varchar(200)', primaryKey: true },
      mime_type: { type: 'varchar(64)', notNull: true },
      content: { type: 'bytea', notNull: true },
      created_at: {
        type: 'timestamptz',
        notNull: true,
        default: pgm.func('now()'),
      },
    },
    { ifNotExists: true }
  );

  pgm.createTable(
    'app_settings',
    {
      setting_key: { type: 'varchar(100)', primaryKey: true },
      setting_value: { type: 'jsonb', notNull: true },
      updated_at: {
        type: 'timestamptz',
        notNull: true,
        default: pgm.func('now()'),
      },
    },
    { ifNotExists: true }
  );
}

export function down(pgm) {
  pgm.dropTable('app_settings', { ifExists: true });
  pgm.dropTable('uploaded_media', { ifExists: true });
}
