export const shorthands = undefined;

export function up(pgm) {
  pgm.alterColumn('users', 'password_hash', {
    notNull: false,
  });
  pgm.addColumn('users', {
    google_subject: {
      type: 'varchar(255)',
      unique: true,
    },
  });
  pgm.createIndex('users', 'google_subject', {
    unique: true,
  });
}

export function down(pgm) {
  pgm.dropIndex('users', 'google_subject');
  pgm.dropColumn('users', 'google_subject');
  pgm.sql(`
    UPDATE users
    SET password_hash = ''
    WHERE password_hash IS NULL
  `);
  pgm.sql("DELETE FROM users WHERE password_hash = ''");
  pgm.alterColumn('users', 'password_hash', {
    notNull: true,
  });
}
