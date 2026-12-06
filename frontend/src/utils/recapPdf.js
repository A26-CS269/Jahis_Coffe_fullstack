import { formatRupiah } from '../services/api.js';

function formatTimeWib(iso) {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

function formatReadableDate(dateStr) {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function formatReadableMonth(monthStr) {
  if (!monthStr) return '-';
  const [y, m] = monthStr.split('-').map(Number);
  if (!y || !m) return monthStr;
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

export async function exportRecapToPdf(recap) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(44, 26, 18); // espresso-900
  doc.rect(0, 0, pageWidth, 30, 'F');

  doc.setTextColor(245, 176, 39); // amber-cta
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('JAHIS COFFEE', 14, 13);

  doc.setTextColor(250, 246, 240); // cream-50
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Laporan Rekapitulasi Penjualan • Terangi Jalanmu', 14, 20);

  const printedAt = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  doc.setFontSize(8.5);
  doc.text(`Dicetak: ${printedAt} WIB`, pageWidth - 14, 13, { align: 'right' });
  doc.text(`Periode Harian: ${formatReadableDate(recap.date)}`, pageWidth - 14, 19, {
    align: 'right',
  });
  doc.text(`Periode Bulanan: ${formatReadableMonth(recap.month)}`, pageWidth - 14, 24.5, {
    align: 'right',
  });

  // Ringkasan Penjualan Hari Ini & Bulan Ini
  const today = recap.today || {};
  const month = recap.month_summary || {};

  doc.setTextColor(44, 26, 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Ringkasan Pendapatan', 14, 40);

  autoTable(doc, {
    startY: 43,
    head: [['Periode', 'Order Valid', 'Selesai', 'QRIS', 'Kasir', 'Total Omzet']],
    body: [
      [
        `Harian (${formatReadableDate(recap.date)})`,
        `${today.confirmed_orders || 0} order`,
        `${today.completed_orders || 0} order`,
        formatRupiah(today.qris_revenue || 0),
        formatRupiah(today.cashier_revenue || 0),
        formatRupiah(today.total_revenue || 0),
      ],
      [
        `Bulanan (${formatReadableMonth(recap.month)})`,
        `${month.confirmed_orders || 0} order`,
        `${month.completed_orders || 0} order`,
        formatRupiah(month.qris_revenue || 0),
        formatRupiah(month.cashier_revenue || 0),
        formatRupiah(month.total_revenue || 0),
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [44, 26, 18], textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [44, 26, 18] },
    columnStyles: {
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // Menu Terlaris Bulan Ini
  let nextY = doc.lastAutoTable.finalY + 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`2. Menu Terlaris (${formatReadableMonth(recap.month)})`, 14, nextY);

  const topMonth = recap.top_products_month || [];
  autoTable(doc, {
    startY: nextY + 3,
    head: [['No', 'Nama Menu', 'Terjual (Cup)', 'Total Penjualan']],
    body:
      topMonth.length > 0
        ? topMonth.map((item, idx) => [
            String(idx + 1),
            item.product_name,
            `${item.qty_sold} cup`,
            formatRupiah(item.revenue),
          ])
        : [['-', 'Belum ada data penjualan bulan ini', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [91, 60, 45], textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [44, 26, 18] },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      2: { halign: 'right' },
      3: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // Rekap Harian dalam Bulan Terpilih
  nextY = doc.lastAutoTable.finalY + 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`3. Rekap Harian (${formatReadableMonth(recap.month)})`, 14, nextY);

  const daily = recap.daily_breakdown || [];
  autoTable(doc, {
    startY: nextY + 3,
    head: [['Tanggal', 'Jumlah Order', 'QRIS', 'Kasir', 'Total Omzet']],
    body:
      daily.length > 0
        ? daily.map((d) => [
            formatReadableDate(d.date),
            `${d.orders_count} order`,
            formatRupiah(d.qris_revenue),
            formatRupiah(d.cashier_revenue),
            formatRupiah(d.total_revenue),
          ])
        : [['-', 'Belum ada transaksi terkonfirmasi pada bulan ini', '-', '-', '-']],
    theme: 'grid',
    headStyles: { fillColor: [91, 60, 45], textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [44, 26, 18] },
    columnStyles: {
      1: { halign: 'center' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // Rincian Transaksi Tanggal Terpilih
  nextY = doc.lastAutoTable.finalY + 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`4. Rincian Transaksi (${formatReadableDate(recap.date)})`, 14, nextY);

  const todayOrders = recap.today_orders || [];
  autoTable(doc, {
    startY: nextY + 3,
    head: [['Kode', 'Jam', 'Meja', 'Pelanggan', 'Pesanan', 'Metode', 'Total']],
    body:
      todayOrders.length > 0
        ? todayOrders.map((o) => [
            o.order_code,
            formatTimeWib(o.created_at),
            o.table_number,
            o.customer_name,
            o.items_summary || '-',
            o.payment_method === 'qris' ? 'QRIS' : 'Kasir',
            formatRupiah(o.total_amount),
          ])
        : [['-', '-', '-', 'Belum ada transaksi terkonfirmasi pada tanggal ini', '-', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [44, 26, 18], textColor: [255, 255, 255], fontSize: 8 },
    bodyStyles: { fontSize: 7.8, textColor: [44, 26, 18] },
    columnStyles: {
      0: { cellWidth: 26 },
      1: { cellWidth: 14, halign: 'center' },
      2: { cellWidth: 16 },
      5: { cellWidth: 14, halign: 'center' },
      6: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
    },
  });

  const fileName = `Laporan-Penjualan-JahisCoffee-${recap.date}.pdf`;
  doc.save(fileName);
  return fileName;
}
