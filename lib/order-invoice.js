import { paymentQrUrl } from './payment-qr.js';
import { sellingUnitLabel } from './selling-units.js';
import { orderBank, saleAmounts } from './sale-terms.js';

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const amount = value => {
  if (value === null || value === undefined || typeof value === 'boolean' || String(value).trim() === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

export function invoicePaymentDetails(order, { payment, receivable } = {}) {
  const bank = orderBank(order);
  const total = receivable ? amount(receivable.total) : amount(order?.estimatedTotal);
  const paid = receivable ? amount(receivable.paid) : null;
  const reference = String(receivable?.invoice_number || order?.id || '').trim();
  const result = { bank, reference, total, paid, due: null, qrUrl: '', reason: 'unknown' };
  if (receivable?.status === 'void') return { ...result, reason: 'void' };
  if (total === null || (receivable && paid === null)) return result;
  const orderTotal = amount(order?.estimatedTotal);
  if (receivable && (orderTotal === null || Math.abs(total - orderTotal) > 0.01)) return { ...result, reason: 'mismatch' };
  const due = Math.max(0, Math.round((total - (paid || 0)) * 100) / 100);
  if (due === 0 || receivable?.status === 'paid') return { ...result, due: 0, reason: receivable ? 'paid' : 'zero' };
  if (!bank || !reference || Math.round(due) <= 0) return { ...result, due };
  return { ...result, due, qrUrl: paymentQrUrl(reference, due, order), reason: 'ready' };
}

// Read only the saved price before the first tracked manual adjustment. Never
// substitute a catalogue list price, private price floor, or stale line total.
export function buildOrderInvoiceHtml(order, { showOriginalPrice = false, locale = 'vi', payment, receivable } = {}) {
  const en = locale === 'en';
  const text = (vi, english) => en ? english : vi;
  const number = new Intl.NumberFormat(en ? 'en-US' : 'vi-VN', { maximumFractionDigits: 3 });
  const currency = new Intl.NumberFormat(en ? 'en-US' : 'vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 2 });
  const money = value => value === null ? '—' : currency.format(value);
  const lines = Array.isArray(order?.lines) ? order.lines : [];
  const resolved = lines.map(line => {
    const price = amount(line?.price), qty = amount(line?.qty);
    const total = price !== null && qty !== null && Number.isFinite(price * qty) ? Math.round(price * qty * 100) / 100 : null;
    return { line, price, qty, total, original: amount(line?.priceBeforeEdit) };
  });
  const subtotal = resolved.length && resolved.every(item => item.total !== null)
    ? Math.round(resolved.reduce((sum, item) => sum + item.total, 0) * 100) / 100 : null;
  const total = amount(order?.estimatedTotal);
  const net = amount(order?.netTotal ?? total);
  const adjustment = subtotal !== null && net !== null ? Math.round((net - subtotal) * 100) / 100 : null;
  const columns = showOriginalPrice ? 5 : 4;
  const name = line => typeof line?.name === 'string' ? line.name : line?.name?.[en ? 'en' : 'vi'] || line?.name?.vi || line?.name?.en || text('Sản phẩm', 'Product');
  const rows = resolved.map(({ line, price, qty, total: lineTotal, original }, index) => `<tr data-line-index="${index}">
    <td>${escapeHtml(name(line))}</td>
    <td class="numeric">${qty === null ? '—' : number.format(qty)} ${escapeHtml(sellingUnitLabel(line?.unit, en ? 'en' : 'vi'))}</td>
    ${showOriginalPrice ? `<td class="numeric">${money(original)}</td>` : ''}
    <td class="numeric">${money(price)}</td><td class="numeric">${money(lineTotal)}</td></tr>`).join('');
  const date = order?.ts ? new Date(order.ts) : null;
  const issued = date && Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(en ? 'en-GB' : 'vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date) : '—';
  const summaryRow = (label, value, className = '') => `<tr class="${className}"><td colspan="${columns - 1}">${label}</td><td class="numeric">${value}</td></tr>`;
  const delta = adjustment === null || adjustment === 0 ? '' : summaryRow(text('Điều chỉnh theo tổng đơn đã chốt', 'Adjustment to recorded order total'), `${adjustment < 0 ? '−' : '+'}${money(Math.abs(adjustment))}`);
  const pay = invoicePaymentDetails(order, { payment, receivable });
  const paymentSection = `<section class="payment"><h2>${text('Thanh toán', 'Payment')}</h2>${pay.qrUrl ? `
    <div class="payment-details"><figure><img src="${escapeHtml(pay.qrUrl)}" width="320" height="320" alt="${text('Mã QR thanh toán', 'Payment QR code')}">
    <figcaption><a download="Hoang-Long-QR.png" href="${escapeHtml(pay.qrUrl)}">${text('Lưu ảnh QR', 'Save QR image')}</a></figcaption></figure><div>
    <p class="label">${receivable ? text('Còn thanh toán', 'Remaining balance') : text('Theo tổng đơn đã ghi nhận', 'At the recorded order total')}</p><strong class="balance">${money(pay.due)}</strong>
    ${receivable && pay.paid > 0 ? `<p class="meta">${text('Đã ghi nhận', 'Recorded paid')} · ${money(pay.paid)}</p>` : ''}
    <dl>${[[text('Ngân hàng', 'Bank'),pay.bank.bankShortName],[text('Số tài khoản', 'Account number'),pay.bank.accountNumber],[text('Chủ tài khoản', 'Account holder'),pay.bank.accountName],[text('Nội dung', 'Reference'),pay.reference]].map(([label,value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>
    <p class="meta">${text('Kiểm tra tên người nhận và số tiền trước khi chuyển khoản.', 'Check the recipient and amount before transferring.')}</p></div></div>
    <p class="meta" id="invoice-qr-fallback" hidden>${text('Chưa tải được mã QR. Có thể chuyển khoản bằng thông tin tài khoản phía trên.', 'The QR code could not load. Use the bank details above to transfer manually.')}</p>`
    : `<p>${pay.reason === 'paid' ? text('Đã ghi nhận thanh toán đủ.', 'Payment recorded in full.') : pay.reason === 'zero' ? text('Không có số tiền cần thanh toán.', 'No payment is due.') : pay.reason === 'void' ? text('Yêu cầu thanh toán đã hủy.', 'The payment request has been voided.') : text('Cần xác nhận lại số tiền thanh toán trước khi tạo mã QR.', 'Confirm the payment amount before generating a QR code.')}</p>`}</section>`;
  return `<!DOCTYPE html><html lang="${en ? 'en' : 'vi'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${text('Hóa đơn', 'Invoice')} ${escapeHtml(order?.id)}</title>
    <style>
      *{box-sizing:border-box}html{background:#eeeee8}body{max-width:850px;margin:24px auto;padding:38px 46px;background:white;color:#172e25;font:14px/1.5 Arial,sans-serif;font-variant-numeric:tabular-nums}
      header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:16px;margin-bottom:18px;border-bottom:3px solid #264c3d}p,dd{margin:0;overflow-wrap:anywhere}.brand,h1,.balance{font-family:Georgia,serif}.brand{font-size:28px;line-height:1.2;color:#174a36}.heading h1{font:600 14px/1.4 Arial,sans-serif;color:#4c5e55;margin:5px 0 0}.identity{border-left:1px solid #cdd8ce;padding-left:16px}.label,.eyebrow,dt{font-size:11px;color:#52645b}.eyebrow,.label{letter-spacing:.09em;text-transform:uppercase}.identity{text-align:right}.identity p{font-size:12px}.identity strong{display:block;overflow-wrap:anywhere}
      h1{margin:20px 0 12px;font-size:clamp(27px,4vw,36px);font-weight:500;line-height:1.15}h2{font-size:14px;margin:0 0 8px}.customer{white-space:pre-line}.customer strong{font-size:16px}.meta,.note{color:#546158;font-size:12px}.note{margin-top:12px}hr{border:0;border-top:1px solid #ccd6ce;margin:18px 0 8px}
      table{width:100%;border-collapse:collapse;margin:18px 0;line-height:1.35}th,td{padding:10px 6px;border-bottom:1px solid #d7dfd9}th{background:#edf2ed;font-size:11px;text-align:left}td:first-child{overflow-wrap:anywhere}.numeric{text-align:right}.total{font-weight:700;color:#193f30;font-size:16px}.total td{border-block:2px solid #527660}tfoot tr:not(.total){font-size:12px}
      .payment{break-inside:avoid;border:1px solid #c4d1c6;border-radius:8px;padding:16px;margin:18px 0}.payment h2{font-size:17px}.payment-details{display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);align-items:center;gap:24px}.payment figure{margin:0;text-align:center}.payment img{width:100%;height:auto;image-rendering:pixelated;background:white}.payment a{display:inline-block;padding:8px 12px;color:#194c38;font-weight:600}.balance{font-size:26px;font-weight:600}dl{margin:12px 0}dl div{padding:3px 0}dd{font-size:14px;font-weight:600}
      @media screen and (max-width:620px){body{margin:0;padding:18px 14px}.brand{font-size:23px}.identity{padding-left:10px}.identity{max-width:46%}th,td{padding:7px 3px;font-size:12px}th{font-size:10px}.payment{padding:12px}.payment-details{grid-template-columns:1fr;gap:12px}.payment img{max-width:340px}.payment figure{width:100%}dl{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px}.total td{font-size:14px}}
      @page{size:A4;margin:13mm}@media print{html{background:white}body{margin:0;padding:0;max-width:none;font-size:12px}thead{display:table-header-group}tfoot{display:table-row-group}tr{break-inside:avoid}.payment-details{grid-template-columns:76mm minmax(0,1fr)}figcaption{display:none}.payment{padding:4mm}.payment img{display:block}th{print-color-adjust:exact}.payment img[hidden]{display:none}}
    </style></head><body>
    <header><div class="heading"><p class="brand">Trà Hoàng Long</p><h1>${text('Hóa đơn tạm tính', 'Preliminary invoice')}</h1></div><div class="identity"><span class="label">${text('Đơn hàng', 'Order')}</span><strong>${escapeHtml(order?.id)}</strong><p>${escapeHtml(issued)}</p></div></header>
    <p class="label">${text('Khách hàng', 'Customer')}</p><p class="customer"><strong>${escapeHtml(order?.customerName)}</strong>${[order?.contact, order?.address].filter(Boolean).map(value => `<br>${escapeHtml(value)}`).join('')}${order?.taxNumber ? `<br>${text('Mã số thuế', 'Tax number')}: ${escapeHtml(order.taxNumber)}` : ''}</p>
    <table><thead><tr><th>${text('Sản phẩm', 'Product')}</th><th class="numeric">${text('Số lượng', 'Quantity')}</th>${showOriginalPrice ? `<th class="numeric" data-column="original-price">${text('Giá gốc', 'Original price')}</th>` : ''}<th class="numeric">${text('Đơn giá', 'Unit price')}</th><th class="numeric">${text('Thành tiền', 'Amount')}</th></tr></thead><tbody>${rows}</tbody><tfoot>
    ${subtotal === null ? '' : summaryRow(text('Tiền hàng', 'Subtotal'), money(subtotal))}${delta}
    ${order?.saleVatRate > 0 ? summaryRow('VAT '+Number(order.saleVatRate)+'%', money(saleAmounts(net,order.saleVatRate).tax)) : ''}
    ${summaryRow(text('Tổng cộng', 'Total'), total === null ? text('Chưa báo giá', 'Awaiting quotation') : money(total), 'total')}
    </tfoot></table>
    ${showOriginalPrice ? `<p class="note">${text('Giá gốc là giá trước lần sửa giá riêng đầu tiên đã được lưu cho dòng sản phẩm trong đơn, không phải giá niêm yết hay giá vốn. Dấu “—” nghĩa là chưa lưu được giá trước sửa.', 'Original price is the saved price before the first tracked per-order adjustment to that line, not a catalogue list price or internal cost. “—” means no pre-edit price was saved.')}</p>` : ''}
    ${paymentSection}
    ${order?.note ? `<h2>${text('Ghi chú', 'Notes')}</h2><p class="customer">${escapeHtml(order.note)}</p>` : ''}
    <hr><p class="meta">${text('Bản tạm tính từ thông tin đã lưu của đơn hàng; không thay thế hóa đơn điện tử.', 'A preliminary statement of the saved order details; not an electronic tax invoice.')}</p>
    </body></html>`;
}
