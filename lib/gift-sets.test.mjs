import test from 'node:test';
import assert from 'node:assert/strict';
import { composeGiftNote, giftContents, giftEnquiryInput, isGiftProduct } from './gift-sets.js';

const id = '3f1c2b9e-1d2a-4c3b-9a8e-7b6c5d4e3f21';

test('gift products are recognised by line', () => {
  assert.equal(isGiftProduct({ line: 'gift' }), true);
  assert.equal(isGiftProduct({ line: 'reserve' }), false);
});

test('box contents split on new lines, dots and plus signs', () => {
  assert.deepEqual(giftContents({ packSize: 'Hũ Shan Tuyết 100g\nHũ Hồng Trà 100g · Thiệp' }), ['Hũ Shan Tuyết 100g', 'Hũ Hồng Trà 100g', 'Thiệp']);
  assert.deepEqual(giftContents({ packSize: '2 hũ 100g + túi vải' }), ['2 hũ 100g', 'túi vải']);
  assert.deepEqual(giftContents({}), []);
});

test('gift note hides price by default and keeps the customer note', () => {
  const note = composeGiftNote({ message: 'Chúc mừng năm mới', sender: 'Gia đình Lan', forSomeoneElse: true, recipientName: 'Chú Minh', recipientPhone: '0903333841', deliveryDate: '2027-02-01' }, 'Gọi trước khi giao');
  assert.match(note, /\[QUÀ TẶNG\]/);
  assert.match(note, /Thiệp: "Chúc mừng năm mới"/);
  assert.match(note, /Chú Minh · 0903333841/);
  assert.match(note, /01\/02\/2027/);
  assert.match(note, /KHÔNG ghi giá/);
  assert.match(note, /Ghi chú khách: Gọi trước khi giao/);
});

test('gift note rejects overlong messages and bad dates', () => {
  assert.throws(() => composeGiftNote({ message: 'x'.repeat(301) }));
  assert.throws(() => composeGiftNote({ deliveryDate: '2027-02-30' }));
});

test('corporate enquiry becomes a quote with structured note', () => {
  const out = giftEnquiryInput({ requestId: id, name: 'Anh Tuấn', business: 'UBND xã', contact: '0903333841', quantity: 120, setId: 'hop-tet-shan', deliveryBy: '2027-01-20', vat: true, logoCard: true, note: 'Giao 3 địa điểm', consent: true });
  assert.equal(out.intent, 'quote');
  assert.equal(out.attribution.campaign, 'event_contact_v1');
  assert.match(out.note, /Số hộp: 120/);
  assert.match(out.note, /hóa đơn VAT/);
  assert.match(out.note, /20\/01\/2027/);
});

test('corporate enquiry rejects unknown fields, missing consent and bad quantities', () => {
  assert.throws(() => giftEnquiryInput({ requestId: id, quantity: 1, consent: true, extra: 1 }));
  assert.throws(() => giftEnquiryInput({ requestId: id, quantity: 1 }), /consent_required/);
  assert.throws(() => giftEnquiryInput({ requestId: id, quantity: 0, consent: true }));
  assert.throws(() => giftEnquiryInput({ requestId: id, quantity: 2, setId: '../x', consent: true }));
});
