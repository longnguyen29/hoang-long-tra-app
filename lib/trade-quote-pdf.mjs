import { quotePriceBasis, priceMinimumLabel, quotedLine, quoteQuantityLabel } from './trade-line-units.js';

const portraitWidth = 120; // PDF points, approximately 4.2 cm on A4.
const green = '#193D32';
const muted = '#586960';
const gold = '#906F38';
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 });
const date = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' });
const label = text => ({ text, color: gold, fontSize: 8, bold: true, characterSpacing: 0.7 });
const right = text => ({ text, alignment: 'right' });
const grid = { hLineWidth: () => 0.5, hLineColor: () => '#D7DFD9', vLineWidth: () => 0,
  paddingLeft: () => 9, paddingRight: () => 9, paddingTop: () => 10, paddingBottom: () => 10 };

const ink = '#172F35';
const brass = '#9A7846';
const corporateRule = (width, color, thickness) => ({ canvas: [
  { type: 'line', x1: 0, y1: 0, x2: width, y2: 0, lineColor: color, lineWidth: thickness },
] });

function corporateHeading(quote, title, issued, expiry) {
  const field = (caption, value, detail) => ({ stack: [
    { text: caption, fontSize: 8, color: brass, bold: true, characterSpacing: 0.7 },
    { text: value, fontSize: 12, bold: true, margin: [0, 5, 0, 0] },
    ...(detail ? [{ text: detail, fontSize: 9, color: muted, margin: [0, 3, 0, 0] }] : []),
  ] });
  return [
    { columns: [{ width: '*', text: 'HOUSE OF HOÀNG LONG', bold: true, characterSpacing: 1.8, fontSize: 11 },
      { width: 'auto', text: quote.id, alignment: 'right', fontSize: 9, color: muted }] },
    { ...corporateRule(507, ink, 1), margin: [0, 10, 0, 19] },
    { text: title, fontSize: 36, bold: true, color: ink },
    { ...corporateRule(48, brass, 2), margin: [0, 9, 0, 19] },
    { columns: [
      { width: '*', ...field('KÍNH GỬI', quote.customer_name || 'Quý khách', quote.address) },
      { width: 92, ...field('NGÀY LẬP', issued) },
      { width: 96, ...field('HIỆU LỰC', expiry) },
    ], columnGap: 14, margin: [0, 0, 0, 18] },
  ];
}

export function tradeQuoteDocument(quote, photos = [], format = 'quantity', style = 'classic') {
  const priceOnly = format === 'prices';
  const corporate = style === 'corporate';
  const title = priceOnly ? 'Bảng đơn giá' : 'Báo giá theo số lượng';
  const issued = date.format(new Date(quote.created_at));
  const expiry = quote.valid_until ? date.format(new Date(quote.valid_until)) : 'Vô thời hạn';
  const rows = quote.lines.map((line, index) => {
    const display = quotedLine(line);
    const name = { text: line.name?.vi || line.name?.en || (typeof line.name === 'string' ? line.name : '—'), bold: true };
    const image = photos[index];
    const withPhotoSpacing = cell => image ? { ...cell, margin: [0, portraitWidth / 2 - 12, 0, 0] } : cell;
    const product = image ? { columns: [{ image, width: portraitWidth }, withPhotoSpacing(name)], columnGap: 10 } : name;
    if (priceOnly) return [
      product, withPhotoSpacing(right(quotePriceBasis(line))),
      withPhotoSpacing({ alignment: 'right', stack: [right(number.format(display.price)),
        ...(line.priceMinimum ? [{ text: priceMinimumLabel(line), fontSize: 8, color: muted, margin: [0, 3, 0, 0] }] : []),
      ] }),
    ];
    return [product,
      withPhotoSpacing(line.carton ? { alignment: 'right', stack: [
        { text: number.format(display.qty) + ' thùng', bold: true },
        { text: number.format(line.carton.kg) + ' kg/thùng', fontSize: 8, color: muted, margin: [0, 2, 0, 0] },
      ] } : right(quoteQuantityLabel(line))), withPhotoSpacing(line.priceMinimum ? { alignment: 'right', stack: [
        right(number.format(display.price)), { text: priceMinimumLabel(line), fontSize: 8, color: muted, margin: [0, 3, 0, 0] },
      ] } : right(number.format(display.price))), withPhotoSpacing(right(number.format(display.qty * display.price))),
    ];
  });
  const discount = Number(quote.discount_percent);
  const payment = { qr: 'Chuyển khoản', cash: 'Tiền mặt' }[quote.payment_method];
  return {
    info: { title: 'Báo giá Trà Hoàng Long · ' + quote.id, author: 'Trà Hoàng Long' },
    pageSize: 'A4', pageMargins: [44, 45, 44, 56],
    defaultStyle: { font: 'Roboto', fontSize: 10, color: corporate ? ink : green, lineHeight: 1.2 },
    footer: (page, pages) => ({ margin: [44, 0], stack: [
      { canvas: [{ type: 'line', x1: 0, x2: 507, y1: 0, y2: 0, lineColor: '#BFCBC2', lineWidth: 0.6 }] },
      { columns: [corporate ? { stack: [{ text: 'Công ty TNHH Thương Mại Trà Hoàng Long', bold: true }, 'hoanglongtra.com'] } : 'hoanglongtra.com', right(page + ' / ' + pages)], margin: [0, 9, 0, 0], fontSize: 9, color: muted },
    ] }),
    content: [
      ...(corporate ? corporateHeading(quote, title, issued, expiry) : [
      { columns: [label('TRÀ HOÀNG LONG'), { ...right(quote.id), fontSize: 9, color: muted }] },
      { text: title, fontSize: 32, bold: true, margin: [0, 15, 0, 16] },
      { columns: [
        { width: '*', stack: [label('KÍNH GỬI'), { text: quote.customer_name || 'Quý khách', bold: true, fontSize: 14, margin: [0, 5, 0, 2] }, { text: quote.address || '', color: muted }] },
        { width: 170, alignment: 'right', stack: ['Ngày lập  ·  ' + issued, { text: 'Hiệu lực  ·  ' + expiry, margin: [0, 5, 0, 0] }] },
      ], columnGap: 20, margin: [0, 0, 0, 25] },
      ]),
      { text: 'Đơn vị tiền tệ: VND', alignment: 'right', color: muted, fontSize: 9, margin: [0, 0, 0, 5] },
      { table: { widths: priceOnly ? ['*', 85, 100] : ['*', 65, 75, 88], headerRows: 1, dontBreakRows: true, body: [
        (priceOnly ? ['Sản phẩm / Quy cách', 'Đơn vị tính', 'Đơn giá'] : ['Sản phẩm / Quy cách', 'Số lượng', 'Đơn giá', 'Thành tiền']).map((text, i) => ({ text, bold: true, color: corporate ? ink : '#FFFFFF', fillColor: corporate ? '#E9E6DF' : green, alignment: i ? 'right' : 'left' })), ...rows,
      ] }, layout: grid },
      ...(priceOnly && discount > 0 ? [{ text: 'Chiết khấu: ' + number.format(discount) + '%', margin: [0, 10, 0, 0] }] : []),
      ...(!priceOnly ? [{ unbreakable: true, margin: [0, 12, 0, 15], stack: [
        ...(discount > 0 ? [
          { columns: [right('Cộng tiền hàng'), { ...right(number.format(quote.subtotal)), width: 110 }] },
          { columns: [right('Chiết khấu ' + number.format(discount) + '%'), { ...right('−' + number.format(quote.subtotal - quote.total)), width: 110 }], margin: [0, 4, 0, 8] },
        ] : []),
        { table: { widths: ['*', 'auto'], body: [[
          { text: 'Tổng báo giá', fillColor: corporate ? ink : '#EAF0EB', color: corporate ? '#FFFFFF' : green, bold: true },
          { ...right(number.format(quote.total) + ' ₫'), fontSize: 15, bold: true, fillColor: corporate ? ink : '#EAF0EB', color: corporate ? '#FFFFFF' : green },
        ]] }, layout: { ...grid, hLineWidth: () => 0 } },
      ] }] : []),
      ...(payment ? [{ text: [{ text: 'Thanh toán   ', bold: true }, payment], margin: [0, 4, 0, 5] }] : []),
      ...(quote.terms?.trim() ? [{ text: quote.terms.trim(), color: muted }] : []),
    ],
  };
}

// Keep the export local. A missing photo must never prevent a customer quote.
async function roundThumbnail(source) {
  try {
    const url = new URL(source, location.href);
    if (!['https:', 'http:'].includes(url.protocol)) return null;
    const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    const bitmap = await createImageBitmap(await response.blob());
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 512;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = '#CFD8CE';
      ctx.beginPath(); ctx.arc(256, 256, 255, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(256, 256, 252, 0, Math.PI * 2); ctx.clip();
      const side = Math.min(bitmap.width, bitmap.height);
      ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 4, 4, 504, 504);
      return canvas.toDataURL('image/jpeg', 0.9);
    } finally { bitmap.close(); }
  } catch { return null; }
}

export async function downloadTradeQuote(quote, sources = [], format = 'quantity', style = 'classic') {
  const [{ default: pdfMake }, { default: fonts }] = await Promise.all([
    import('pdfmake/build/pdfmake.js'), import('pdfmake/build/vfs_fonts.js'),
  ]);
  const cache = new Map();
  const photos = await Promise.all(sources.map(source => {
    if (!source) return null;
    if (!cache.has(source)) cache.set(source, roundThumbnail(source));
    return cache.get(source);
  }));
  const pdf = pdfMake.createPdf(tradeQuoteDocument(quote, photos, format, style), undefined, undefined, fonts);
  await new Promise(resolve => pdf.download((format === 'prices' ? 'Bang-don-gia-' : 'Bao-gia-') + 'Hoang-Long-' + quote.id + '.pdf', resolve));
}
