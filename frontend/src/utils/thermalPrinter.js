const LINE_WIDTH = 32; // Standar kertas thermal 57x30 mm (lebar cetak efektif 48 mm = 32 karakter Font A)

const KNOWN_PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb', // Standar BLE POS Thermal Printer
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2', // Goojprt / Panda / Xprinter / Zjiang
  '49535343-fe7d-4ae5-8fa9-9fafd205e455', // ISSC / Eppos / Blueprint / MPT-II / RPP02N
  '0000ff00-0000-1000-8000-00805f9b34fb', // Generic Mini Thermal 57mm/58mm
  '0000ffe0-0000-1000-8000-00805f9b34fb', // BLE UART Serial Thermal
  '0000ae30-0000-1000-8000-00805f9b34fb', // Portable BLE Receipt Printer
  '0000fee7-0000-1000-8000-00805f9b34fb', // Mini Pocket / POS BLE Printer
  '00001101-0000-1000-8000-00805f9b34fb', // Serial Port Profile UUID
];

let activeDevice = null;
let activeCharacteristic = null;
let printerBusy = false;
const listeners = new Set();

function notifyListeners() {
  const snapshot = getPrinterState();
  for (const fn of listeners) {
    try {
      fn(snapshot);
    } catch {
      // Abaikan error listener
    }
  }
}

export function isWebBluetoothSupported() {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.bluetooth !== 'undefined' &&
    typeof navigator.bluetooth.requestDevice === 'function'
  );
}

export function getPrinterState() {
  const connected = Boolean(activeDevice?.gatt?.connected && activeCharacteristic);
  return {
    supported: isWebBluetoothSupported(),
    connected,
    hasPairedDevice: Boolean(activeDevice),
    deviceName: activeDevice?.name || (connected ? 'Printer Thermal 57mm' : ''),
    busy: printerBusy,
  };
}

export function subscribePrinterState(callback) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export function sanitizeThermalAscii(input) {
  return String(input ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/[•·]/g, '-')
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E]/g, '')
    .trim();
}

export function formatReceiptCurrency(amount) {
  const num = Math.round(Number(amount || 0));
  const formatted = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(num);
  return sanitizeThermalAscii(`Rp ${formatted}`);
}

export function formatReceiptDateTime(isoString) {
  const date = isoString ? new Date(isoString) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const parts = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(safeDate);

  const pick = (type) => parts.find((p) => p.type === type)?.value || '00';
  return `${pick('day')}/${pick('month')}/${pick('year')} ${pick('hour')}:${pick('minute')} WIB`;
}

function padLeftRight(left, right, width = LINE_WIDTH) {
  const cleanLeft = sanitizeThermalAscii(left);
  const cleanRight = sanitizeThermalAscii(right);
  const maxLeftLen = Math.max(1, width - cleanRight.length - 1);
  const clippedLeft =
    cleanLeft.length > maxLeftLen
      ? cleanLeft.slice(0, maxLeftLen)
      : cleanLeft;
  const spaces = Math.max(1, width - clippedLeft.length - cleanRight.length);
  return `${clippedLeft}${' '.repeat(spaces)}${cleanRight}`;
}

function wrapTextLines(text, width = LINE_WIDTH) {
  const clean = sanitizeThermalAscii(text);
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    if (word.length > width) {
      if (current) {
        lines.push(current);
        current = '';
      }
      for (let i = 0; i < word.length; i += width) {
        lines.push(word.slice(i, i + width));
      }
      continue;
    }

    const next = current ? `${current} ${word}` : word;
    if (next.length <= width) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function getReceiptPaymentStatusLabel(order) {
  if (!order) return 'LUNAS';
  if (order.status === 'cancelled') return 'DIBATALKAN';
  if (order.status === 'pending_payment') {
    return order.customer_confirmed_payment ? 'DICEK KASIR' : 'BELUM BAYAR';
  }
  return 'LUNAS';
}

export function buildReceiptData(order) {
  const orderCode = sanitizeThermalAscii(order?.order_code || '-');
  const dateTime = formatReceiptDateTime(order?.created_at);
  const customerName = sanitizeThermalAscii(order?.customer_name || 'Pelanggan');
  const pickupLabel = sanitizeThermalAscii(
    order?.table_number || 'Ambil Mandiri'
  );
  const paymentMethodLabel =
    order?.payment_method === 'qris' ? 'QRIS' : 'Tunai Kasir';
  const paymentStatusLabel = getReceiptPaymentStatusLabel(order);

  const rawItems = Array.isArray(order?.items) ? order.items : [];
  let totalCups = 0;
  const normalizedItems = rawItems.map((item) => {
    const qty = Number(item.quantity || 1);
    totalCups += qty;
    const subtotal = Number(
      item.subtotal !== undefined
        ? item.subtotal
        : Number(item.unit_price || item.price || 0) * qty
    );
    const unitPrice = Number(
      item.unit_price !== undefined
        ? item.unit_price
        : item.price !== undefined
        ? item.price
        : Math.round(subtotal / Math.max(1, qty))
    );
    return {
      name: sanitizeThermalAscii(item.product_name || item.name || 'Menu'),
      quantity: qty,
      unitPrice,
      subtotal,
      unitLabel: `${qty} x ${formatReceiptCurrency(unitPrice)}`,
      subtotalLabel: formatReceiptCurrency(subtotal),
    };
  });

  const noteSegments = String(order?.notes || '')
    .split('|')
    .map((part) => sanitizeThermalAscii(part))
    .filter(Boolean);

  const totalAmount = Number(order?.total_amount || 0);
  const cashReceived =
    order?.payment_method === 'cashier' &&
    typeof order?.cash_received === 'number' &&
    order.cash_received >= totalAmount
      ? order.cash_received
      : null;
  const changeAmount =
    cashReceived !== null
      ? typeof order?.change_amount === 'number'
        ? order.change_amount
        : cashReceived - totalAmount
      : null;

  return {
    storeName: 'JAHIS COFFEE',
    storeTagline: `Fresh Brew - ${pickupLabel}`,
    paperSpec: '57x30 mm',
    orderCode,
    dateTime,
    customerName,
    paymentMethodLabel,
    paymentStatusLabel,
    items: normalizedItems,
    totalCups,
    noteSegments,
    totalAmount,
    totalLabel: formatReceiptCurrency(totalAmount),
    cashReceived,
    cashReceivedLabel:
      cashReceived !== null ? formatReceiptCurrency(cashReceived) : null,
    changeAmount,
    changeAmountLabel:
      changeAmount !== null ? formatReceiptCurrency(changeAmount) : null,
  };
}

export function buildPlainText57mmReceipt(order) {
  const data = buildReceiptData(order);
  const divider = '-'.repeat(LINE_WIDTH);
  const center = (txt) => {
    const clean = sanitizeThermalAscii(txt).slice(0, LINE_WIDTH);
    const leftPad = Math.max(0, Math.floor((LINE_WIDTH - clean.length) / 2));
    return `${' '.repeat(leftPad)}${clean}`;
  };

  const lines = [
    center(data.storeName),
    center(data.storeTagline),
    divider,
    `No   : ${data.orderCode}`.slice(0, LINE_WIDTH),
    `Tgl  : ${data.dateTime}`.slice(0, LINE_WIDTH),
    `Nama : ${data.customerName}`.slice(0, LINE_WIDTH),
    `Bayar: ${data.paymentMethodLabel} (${data.paymentStatusLabel})`.slice(
      0,
      LINE_WIDTH
    ),
    divider,
  ];

  for (const item of data.items) {
    lines.push(...wrapTextLines(item.name, LINE_WIDTH));
    lines.push(padLeftRight(`  ${item.unitLabel}`, item.subtotalLabel));
  }

  if (data.noteSegments.length > 0) {
    lines.push(divider);
    lines.push('Catatan:');
    for (const seg of data.noteSegments) {
      lines.push(...wrapTextLines(`- ${seg}`, LINE_WIDTH));
    }
  }

  lines.push(divider);
  lines.push(
    padLeftRight(
      `TOTAL (${data.totalCups || data.items.length} Cup)`,
      data.totalLabel
    )
  );
  if (data.cashReceivedLabel) {
    lines.push(padLeftRight('Tunai', data.cashReceivedLabel));
  }
  if (data.changeAmountLabel) {
    lines.push(padLeftRight('Kembali', data.changeAmountLabel));
  }
  lines.push(divider);
  lines.push(center('Terima kasih sudah ngopi'));
  lines.push(center('di JahisCoffee!'));

  return lines.join('\n');
}

export function buildEscPos57mmBytes(order) {
  const data = buildReceiptData(order);
  const divider = '-'.repeat(LINE_WIDTH);
  const encoder = new TextEncoder();
  const chunks = [];

  const pushBytes = (...bytes) => {
    chunks.push(Uint8Array.from(bytes));
  };
  const pushLine = (text = '') => {
    chunks.push(encoder.encode(`${sanitizeThermalAscii(text)}\n`));
  };

  // ESC @ : Initialize printer
  pushBytes(0x1b, 0x40);
  // ESC M 0 : Pilih Font A standar (32 kolom di kertas 57mm/58mm)
  pushBytes(0x1b, 0x4d, 0x00);
  // ESC 2 : Default line spacing (hemat gulungan diameter 30mm tapi tetap jelas)
  pushBytes(0x1b, 0x32);

  // Header Rata Tengah
  pushBytes(0x1b, 0x61, 0x01); // Align Center
  pushBytes(0x1b, 0x45, 0x01); // Bold ON
  pushBytes(0x1d, 0x21, 0x01); // Double Height, Normal Width (muat 32 karakter)
  pushLine(data.storeName);
  pushBytes(0x1d, 0x21, 0x00); // Normal Size
  pushBytes(0x1b, 0x45, 0x00); // Bold OFF
  pushLine(data.storeTagline);
  pushLine(divider);

  // Metadata Pesanan Rata Kiri
  pushBytes(0x1b, 0x61, 0x00); // Align Left
  pushLine(`No   : ${data.orderCode}`.slice(0, LINE_WIDTH));
  pushLine(`Tgl  : ${data.dateTime}`.slice(0, LINE_WIDTH));
  pushLine(`Nama : ${data.customerName}`.slice(0, LINE_WIDTH));
  pushLine(
    `Bayar: ${data.paymentMethodLabel} (${data.paymentStatusLabel})`.slice(
      0,
      LINE_WIDTH
    )
  );
  pushLine(divider);

  // Daftar Item
  for (const item of data.items) {
    for (const wrapped of wrapTextLines(item.name, LINE_WIDTH)) {
      pushLine(wrapped);
    }
    pushLine(padLeftRight(`  ${item.unitLabel}`, item.subtotalLabel));
  }

  // Catatan Pesanan
  if (data.noteSegments.length > 0) {
    pushLine(divider);
    pushLine('Catatan:');
    for (const seg of data.noteSegments) {
      for (const wrapped of wrapTextLines(`- ${seg}`, LINE_WIDTH)) {
        pushLine(wrapped);
      }
    }
  }

  // Ringkasan Total
  pushLine(divider);
  pushBytes(0x1b, 0x45, 0x01); // Bold ON
  pushLine(
    padLeftRight(
      `TOTAL (${data.totalCups || data.items.length} Cup)`,
      data.totalLabel
    )
  );
  pushBytes(0x1b, 0x45, 0x00); // Bold OFF

  if (data.cashReceivedLabel) {
    pushLine(padLeftRight('Tunai', data.cashReceivedLabel));
  }
  if (data.changeAmountLabel) {
    pushLine(padLeftRight('Kembali', data.changeAmountLabel));
  }
  pushLine(divider);

  // Footer Rata Tengah
  pushBytes(0x1b, 0x61, 0x01); // Align Center
  pushLine('Terima kasih sudah ngopi');
  pushLine('di JahisCoffee!');

  // Feed 3 baris agar pas melewati gerigi sobekan kertas thermal 57x30mm
  pushBytes(0x0a, 0x0a, 0x0a);

  const totalLength = chunks.reduce((sum, arr) => sum + arr.length, 0);
  const merged = new Uint8Array(totalLength);
  let offset = 0;
  for (const arr of chunks) {
    merged.set(arr, offset);
    offset += arr.length;
  }
  return merged;
}

async function resolveWritableCharacteristic(gattServer) {
  const services = await gattServer.getPrimaryServices();
  let fallbackChar = null;

  for (const service of services) {
    try {
      const characteristics = await service.getCharacteristics();
      for (const char of characteristics) {
        if (char.properties?.writeWithoutResponse) {
          return char;
        }
        if (char.properties?.write && !fallbackChar) {
          fallbackChar = char;
        }
      }
    } catch {
      // Lanjut cek service berikutnya bila service ini dibatasi
    }
  }

  return fallbackChar;
}

function attachDisconnectListener(device) {
  if (!device) return;
  const onDisconnected = () => {
    activeCharacteristic = null;
    notifyListeners();
  };
  device.removeEventListener('gattserverdisconnected', onDisconnected);
  device.addEventListener('gattserverdisconnected', onDisconnected);
}

async function connectToGattDevice(device) {
  if (!device?.gatt) {
    throw new Error('Perangkat Bluetooth ini tidak mendukung koneksi GATT.');
  }
  const server = device.gatt.connected
    ? device.gatt
    : await device.gatt.connect();
  const writable = await resolveWritableCharacteristic(server);
  if (!writable) {
    throw new Error(
      'Printer terdeteksi tetapi channel cetak BLE tidak ditemukan. Gunakan tombol Cetak Sistem 57mm bila printer memakai Bluetooth Classic.'
    );
  }
  activeDevice = device;
  activeCharacteristic = writable;
  attachDisconnectListener(device);
  notifyListeners();
  return writable;
}

export async function connectBluetoothPrinter() {
  if (!isWebBluetoothSupported()) {
    throw new Error(
      'Browser ini belum mendukung Web Bluetooth langsung. Gunakan Google Chrome (HP Android / Laptop) atau klik tombol Cetak Sistem (57mm).'
    );
  }

  printerBusy = true;
  notifyListeners();
  try {
    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: KNOWN_PRINTER_SERVICES,
    });
    await connectToGattDevice(device);
    return getPrinterState();
  } catch (err) {
    if (err?.name === 'NotFoundError') {
      throw new Error('Pemilihan printer Bluetooth dibatalkan.');
    }
    throw new Error(
      err?.message || 'Gagal menyambungkan ke printer Bluetooth.'
    );
  } finally {
    printerBusy = false;
    notifyListeners();
  }
}

export function disconnectBluetoothPrinter() {
  try {
    if (activeDevice?.gatt?.connected) {
      activeDevice.gatt.disconnect();
    }
  } catch {
    // Abaikan
  }
  activeDevice = null;
  activeCharacteristic = null;
  notifyListeners();
}

async function ensurePrinterCharacteristic() {
  if (activeDevice?.gatt?.connected && activeCharacteristic) {
    return activeCharacteristic;
  }

  if (activeDevice) {
    return connectToGattDevice(activeDevice);
  }

  if (
    isWebBluetoothSupported() &&
    typeof navigator.bluetooth.getDevices === 'function'
  ) {
    try {
      const permitted = await navigator.bluetooth.getDevices();
      if (permitted.length > 0) {
        return await connectToGattDevice(permitted[0]);
      }
    } catch {
      // Lanjut ke dialog pemilihan perangkat
    }
  }

  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: KNOWN_PRINTER_SERVICES,
  });
  return connectToGattDevice(device);
}

function sleep(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function writeChunkToCharacteristic(characteristic, chunk) {
  if (
    characteristic.properties?.writeWithoutResponse &&
    typeof characteristic.writeValueWithoutResponse === 'function'
  ) {
    await characteristic.writeValueWithoutResponse(chunk);
    return;
  }
  if (typeof characteristic.writeValueWithResponse === 'function') {
    await characteristic.writeValueWithResponse(chunk);
    return;
  }
  await characteristic.writeValue(chunk);
}

export async function printReceiptBluetooth(order) {
  if (!isWebBluetoothSupported()) {
    throw new Error(
      'Browser ini belum mendukung Web Bluetooth langsung. Buka di Chrome atau gunakan tombol Cetak Sistem (57mm).'
    );
  }

  printerBusy = true;
  notifyListeners();
  try {
    const characteristic = await ensurePrinterCharacteristic();
    const payload = buildEscPos57mmBytes(order);

    // Kirim bertahap per 64 byte agar buffer printer thermal mini 57x30mm tidak penuh/terpotong
    const CHUNK_SIZE = 64;
    for (let offset = 0; offset < payload.length; offset += CHUNK_SIZE) {
      const slice = payload.slice(offset, offset + CHUNK_SIZE);
      await writeChunkToCharacteristic(characteristic, slice);
      if (offset + CHUNK_SIZE < payload.length) {
        await sleep(18);
      }
    }

    return {
      deviceName: activeDevice?.name || 'Printer Bluetooth 57mm',
    };
  } catch (err) {
    if (err?.name === 'NotFoundError') {
      throw new Error('Pemilihan printer Bluetooth dibatalkan.');
    }
    throw new Error(
      err?.message ||
        'Gagal mengirim data cetak ke printer Bluetooth. Pastikan printer menyala & kertas 57x30mm terpasang.'
    );
  } finally {
    printerBusy = false;
    notifyListeners();
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function printReceiptBrowser57mm(order) {
  const data = buildReceiptData(order);

  const itemsHtml = data.items
    .map(
      (item) => `
      <div class="item">
        <div class="item-name">${escapeHtml(item.name)}</div>
        <div class="row">
          <span>${escapeHtml(item.unitLabel)}</span>
          <span>${escapeHtml(item.subtotalLabel)}</span>
        </div>
      </div>`
    )
    .join('');

  const notesHtml =
    data.noteSegments.length > 0
      ? `
      <div class="divider"></div>
      <div class="notes">
        <div class="bold">Catatan:</div>
        ${data.noteSegments
          .map((seg) => `<div>- ${escapeHtml(seg)}</div>`)
          .join('')}
      </div>`
      : '';

  const cashHtml = data.cashReceivedLabel
    ? `
      <div class="row">
        <span>Tunai</span>
        <span>${escapeHtml(data.cashReceivedLabel)}</span>
      </div>
      <div class="row">
        <span>Kembali</span>
        <span>${escapeHtml(data.changeAmountLabel || 'Rp 0')}</span>
      </div>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Nota ${escapeHtml(data.orderCode)} - JahisCoffee</title>
  <style>
    @page {
      size: 57mm auto;
      margin: 0mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      color: #000 !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    html, body {
      width: 57mm;
      background: #fff;
      font-family: 'Courier New', Courier, monospace;
      font-size: 10.5px;
      line-height: 1.32;
    }
    .paper {
      width: 48mm;
      margin: 0 auto;
      padding: 2mm 0 4mm 0;
    }
    .center {
      text-align: center;
    }
    .title {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.4px;
    }
    .subtitle {
      font-size: 9.5px;
      margin-top: 1px;
    }
    .divider {
      border-top: 1px dashed #000;
      margin: 4px 0;
    }
    .meta {
      font-size: 9.8px;
    }
    .meta div {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .item {
      margin-bottom: 3px;
    }
    .item-name {
      font-weight: 700;
      word-break: break-word;
    }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 4px;
    }
    .bold {
      font-weight: 800;
    }
    .total-row {
      font-size: 11.5px;
      font-weight: 800;
      margin: 2px 0;
    }
    .notes {
      font-size: 9.5px;
      word-break: break-word;
    }
    .footer {
      margin-top: 4px;
      font-size: 9.5px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="paper">
    <div class="center">
      <div class="title">${escapeHtml(data.storeName)}</div>
      <div class="subtitle">${escapeHtml(data.storeTagline)}</div>
    </div>
    <div class="divider"></div>
    <div class="meta">
      <div>No   : ${escapeHtml(data.orderCode)}</div>
      <div>Tgl  : ${escapeHtml(data.dateTime)}</div>
      <div>Nama : ${escapeHtml(data.customerName)}</div>
      <div>Bayar: ${escapeHtml(data.paymentMethodLabel)} (${escapeHtml(data.paymentStatusLabel)})</div>
    </div>
    <div class="divider"></div>
    ${itemsHtml}
    ${notesHtml}
    <div class="divider"></div>
    <div class="row total-row">
      <span>TOTAL (${data.totalCups || data.items.length} Cup)</span>
      <span>${escapeHtml(data.totalLabel)}</span>
    </div>
    ${cashHtml}
    <div class="divider"></div>
    <div class="footer">
      <div>Terima kasih sudah ngopi</div>
      <div>di JahisCoffee!</div>
    </div>
  </div>
</body>
</html>`;

  const existingFrame = document.getElementById('jahis-thermal-print-frame');
  if (existingFrame) {
    existingFrame.remove();
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'jahis-thermal-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const frameDoc = iframe.contentWindow?.document;
  if (!frameDoc || !iframe.contentWindow) {
    iframe.remove();
    throw new Error('Gagal menyiapkan halaman cetak struk.');
  }

  frameDoc.open();
  frameDoc.write(html);
  frameDoc.close();

  window.setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } finally {
      window.setTimeout(() => {
        iframe.remove();
      }, 2000);
    }
  }, 180);
}
