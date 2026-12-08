export const shorthands = undefined;

export function up(pgm) {
  pgm.alterColumn('orders', 'table_number', {
    notNull: false,
    default: 'Ambil Mandiri',
  });
}

export function down(pgm) {
  pgm.sql(
    "UPDATE orders SET table_number = 'Ambil Mandiri' WHERE table_number IS NULL"
  );
  pgm.alterColumn('orders', 'table_number', {
    notNull: true,
  });
}
