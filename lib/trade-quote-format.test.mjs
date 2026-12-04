import test from 'node:test';
import assert from 'node:assert/strict';
import { tradeQuoteDocument } from './trade-quote-pdf.mjs';
import { quoteMessage, quotePresentation } from './trade-pipeline.js';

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

test('trade template uses actual terms and public contacts in both formats', () => {
  const quote = { id:'BG-MAU', created_at:'2026-11-30', customer_name:'Công ty mẫu', terms:'Giao tại kho.', note:'Ghi chú nội bộ', total:300000,
    lines:[{name:{vi:'Hồng Trà'},unit:'kg',qty:3,price:100000}] };
  for (const format of ['prices','quantity']) {
    const text = JSON.stringify(tradeQuoteDocument(quote,[],format,'trade'));
    assert.match(text,/Giao tại kho\./);
    assert.match(text,/0903 333 841/);
    assert.doesNotMatch(text,/VAT|Ghi chú nội bộ/);
    assert.equal(text.includes('Tổng báo giá'),format==='quantity');
  }
});

test('customer-specific discount is explicit in the PDF and copied quote without leaking internal notes', () => {
  const quote = {id:'QA',customer_name:'Công ty mẫu',created_at:'2026-11-30',discount_percent:8,subtotal:50000000,total:46000000,note:'Nội bộ',lines:[{name:{vi:'Hồng Trà'},unit:'kg',qty:500,price:100000}]};
  for (const render of [(q,f)=>JSON.stringify(tradeQuoteDocument(q,[],f)),quoteMessage]) {
    const quantities = render(quote,'quantity');
    assert.match(quantities,/Chiết khấu thương mại/);
    assert.match(quantities,/4\.000\.000/);
    assert.match(quantities,/46\.000\.000/);
    assert.doesNotMatch(quantities,/Nội bộ/);
    const prices = render(quote,'prices');
    assert.match(prices,/Chiết khấu thương mại/);
    assert.match(prices,/8%/);
    assert.doesNotMatch(prices,/46\.000\.000|4\.000\.000/);
    assert.doesNotMatch(render({...quote,discount_percent:0,total:50000000},'quantity'),/Chiết khấu thương mại/);
  }
});

 test('corporate unit price export separates company and representative and hides placeholder address and totals', () => {
  const quote = {id:'QA',customer_name:'CRM name',address:'Chưa có',created_at:'2026-12-04',discount_percent:5,subtotal:1000000000,total:950000000,lines:[{name:{vi:'Trà sen'},unit:'kg',qty:1000,price:1000000}]};
  const presented = quotePresentation(quote,{recipient:'Quý Công ty',representative:'Anh Long'});
  assert.equal(quote.customer_name,'CRM name');
  for(const render of [(q,f)=>JSON.stringify(tradeQuoteDocument(q,[],f,'corporate')),quoteMessage]){
    const result=render(presented,'prices');
    assert.match(result,/Quý Công ty/);
    assert.match(result,/Đại diện trao đổi: Anh Long/);
    assert.match(result,/Chiết khấu thương mại/);
    assert.match(result,/5%/);
    assert.doesNotMatch(result,/Chưa có|CRM name|950\.000\.000|1\.000\.000\.000|Thành tiền/);
  }
  assert.equal(quotePresentation({...quote,address:'Hà Nội'},{hideAddress:true}).address,'');
  assert.equal(quotePresentation({...quote,address:'Hà Nội'}).address,'Hà Nội');
});
