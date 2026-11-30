import test from 'node:test';
import assert from 'node:assert/strict';
import { tradeQuoteDocument } from './trade-quote-pdf.mjs';
import { quoteMessage } from './trade-pipeline.js';

test('unit price sheet omits quantity and totals while retaining carton basis and minimum in both outputs', () => {
  const quote = {id:'QA',customer_name:'Mẫu',created_at:'2026-11-30',discount_percent:5,subtotal:2200000,total:2090000,
    lines:[{name:{vi:'Hồng Trà'},carton:{count:2,kg:20,price:1100000},priceMinimum:{unit:'t',qty:1}}]};
  for (const render of [(q,f)=>JSON.stringify(tradeQuoteDocument(q,[],f)),quoteMessage]) {
    const basic = render(quote,'prices');
    assert.match(basic,/thùng \(20 kg\)/);
    assert.match(basic,/Áp dụng từ 1 tấn/);
    assert.doesNotMatch(basic,/Tổng báo giá|Tổng dự kiến|Thành tiền|2\.090\.000|2 thùng/);
    assert.match(render(quote,'quantity'),/2\.090\.000/);
  }
});
