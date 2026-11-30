import { sellingUnitLabel } from './selling-units.js';

const green = '#193D32';
const muted = '#586960';
const gold = '#906F38';
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 });
const date = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' });
const label = text => ({ text, color: gold, fontSize: 8, bold: true, characterSpacing: 0.7 });
const right = text => ({ text, alignment: 'right' });
const grid = { hLineWidth: () => 0.5, hLineColor: () => '#D7DFD9', vLineWidth: () => 0,
  paddingLeft: () => 9, paddingRight: () => 9, paddingTop: () => 10, paddingBottom: () => 10 };

export function tradeQuoteDocument(quote) {
  const issued = date.format(new Date(quote.created_at));
  const expiry = quote.valid_until ? date.format(new Date(quote.valid_until)) : 'Vô thời hạn';
  const rows = quote.lines.map(line => [
    { text: line.name?.vi || line.name?.en || (typeof line.name === 'string' ? line.name : '—'), bold: true },
    right(number.format(line.qty) + ' ' + sellingUnitLabel(line.unit)),
    right(number.format(line.price)), right(number.format(line.qty * line.price)),
  ]);
  const discount = Number(quote.discount_percent);
  const payment = { qr: 'Chuyển khoản', cash: 'Tiền mặt' }[quote.payment_method];
  return {
    info: { title: 'Báo giá Trà Hoàng Long · ' + quote.id, author: 'Trà Hoàng Long' },
    pageSize: 'A4', pageMargins: [44, 45, 44, 56],
    defaultStyle: { font: 'Roboto', fontSize: 10, color: green, lineHeight: 1.2 },
    footer: (page, pages) => ({ margin: [44, 0], stack: [
      { canvas: [{ type: 'line', x1: 0, x2: 507, y1: 0, y2: 0, lineColor: '#BFCBC2', lineWidth: 0.6 }] },
      { columns: ['hoanglongtra.com', right(page + ' / ' + pages)], margin: [0, 9, 0, 0], fontSize: 9, color: muted },
    ] }),
    content: [
      { columns: [label('TRÀ HOÀNG LONG'), { ...right(quote.id), fontSize: 9, color: muted }] },
      { text: 'Báo giá sản phẩm', fontSize: 32, bold: true, margin: [0, 15, 0, 16] },
      { columns: [
        { width: '*', stack: [label('KÍNH GỬI'), { text: quote.customer_name || 'Quý khách', bold: true, fontSize: 14, margin: [0, 5, 0, 2] }, { text: quote.address || '', color: muted }] },
        { width: 170, alignment: 'right', stack: ['Ngày lập  ·  ' + issued, { text: 'Hiệu lực  ·  ' + expiry, margin: [0, 5, 0, 0] }] },
      ], columnGap: 20, margin: [0, 0, 0, 25] },
      { text: 'Đơn vị tiền tệ: VND', alignment: 'right', color: muted, fontSize: 9, margin: [0, 0, 0, 5] },
      { table: { widths: ['*', 65, 75, 88], headerRows: 1, dontBreakRows: true, body: [
        ['Sản phẩm / Quy cách', 'Số lượng', 'Đơn giá', 'Thành tiền'].map((text, i) => ({ text, bold: true, color: '#FFFFFF', fillColor: green, alignment: i ? 'right' : 'left' })), ...rows,
      ] }, layout: grid },
      { unbreakable: true, margin: [0, 12, 0, 15], stack: [
        ...(discount > 0 ? [
          { columns: [right('Cộng tiền hàng'), { ...right(number.format(quote.subtotal)), width: 110 }] },
          { columns: [right('Chiết khấu ' + number.format(discount) + '%'), { ...right('−' + number.format(quote.subtotal - quote.total)), width: 110 }], margin: [0, 4, 0, 8] },
        ] : []),
        { table: { widths: ['*', 'auto'], body: [[
          { text: 'Tổng báo giá', fillColor: '#EAF0EB', bold: true },
          { ...right(number.format(quote.total) + ' ₫'), fontSize: 15, bold: true, fillColor: '#EAF0EB' },
        ]] }, layout: { ...grid, hLineWidth: () => 0 } },
      ] },
      ...(payment ? [{ text: [{ text: 'Thanh toán   ', bold: true }, payment], margin: [0, 4, 0, 5] }] : []),
      ...(quote.terms?.trim() ? [{ text: quote.terms.trim(), color: muted }] : []),
    ],
  };
}

export async function downloadTradeQuote(quote) {
  const [{ default: pdfMake }, { default: fonts }] = await Promise.all([
    import('pdfmake/build/pdfmake.js'), import('pdfmake/build/vfs_fonts.js'),
  ]);
  const pdf = pdfMake.createPdf(tradeQuoteDocument(quote), undefined, undefined, fonts);
  await new Promise(resolve => pdf.download('Bao-gia-Hoang-Long-' + quote.id + '.pdf', resolve));
}
