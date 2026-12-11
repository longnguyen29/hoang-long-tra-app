// Gift boxes are ordinary catalogue products on the `gift` line: price, stock
// and availability come from the catalogue, managed in /admin like any tea.
// This module only adds what is different about buying a gift.

export const GIFT_LINE = 'gift';

export const GIFT_LIMITS = { message: 300, sender: 80, recipientName: 80, recipientPhone: 40 };
export const GIFT_ENQUIRY_NOTE_LIMIT = 300;
export const GIFT_ENQUIRY_MAX_BOXES = 100000;

const HIDDEN = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f؜​-‏‪-‮⁠-⁯﻿]/gu;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isGiftProduct(product) {
  return product?.line === GIFT_LINE;
}

function clean(value, limit, { multiline = false } = {}) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new Error('invalid_request');
  let text = value.normalize('NFC').replace(HIDDEN, '');
  text = multiline ? text.replace(/[ \t]+/gu, ' ').replace(/\n{3,}/gu, '\n\n').trim() : text.replace(/\s+/gu, ' ').trim();
  if (text.length > limit) throw new Error('invalid_request');
  return text;
}

function dateField(value) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string' || !DATE.test(value)) throw new Error('invalid_request');
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) throw new Error('invalid_request');
  return value;
}

export function formatGiftDate(value) {
  if (!value) return '';
  const [y, m, d] = value.split('-');
  return `${d}/${m}/${y}`;
}

// What is inside the box. Staff write it in the catalogue "Quy cách" field,
// one item per line (or separated by "·" / "+").
export function giftContents(product) {
  const raw = typeof product?.packSize === 'string' ? product.packSize : '';
  return raw.split(/\r?\n|·|\s\+\s/u).map(item => item.trim()).filter(Boolean);
}

// Gift details travel inside the existing order note, so no schema or order
// pipeline change is needed. Staff see one clearly labelled block.
export function composeGiftNote(gift = {}, customerNote = '') {
  const message = clean(gift.message, GIFT_LIMITS.message, { multiline: true });
  const sender = clean(gift.sender, GIFT_LIMITS.sender);
  const forSomeoneElse = gift.forSomeoneElse === true;
  const recipientName = forSomeoneElse ? clean(gift.recipientName, GIFT_LIMITS.recipientName) : '';
  const recipientPhone = forSomeoneElse ? clean(gift.recipientPhone, GIFT_LIMITS.recipientPhone) : '';
  const deliveryDate = dateField(gift.deliveryDate);
  const lines = [
    '[QUÀ TẶNG]',
    message ? `Thiệp: "${message}"` : 'Thiệp: để trống',
    sender && `Ký tên trên thiệp: ${sender}`,
    forSomeoneElse && `Giao tới người nhận khác người đặt${recipientName ? `: ${recipientName}` : ''}${recipientPhone ? ` · ${recipientPhone}` : ''}`,
    deliveryDate && `Ngày muốn giao: ${formatGiftDate(deliveryDate)}`,
    gift.hidePrice === false ? 'Phiếu giao: được ghi giá' : 'Phiếu giao: KHÔNG ghi giá',
  ].filter(Boolean);
  const note = typeof customerNote === 'string' ? customerNote.trim() : '';
  return [lines.join('\n'), note && `Ghi chú khách: ${note}`].filter(Boolean).join('\n\n');
}

// Corporate / agency orders: many boxes, invoice and delivery date first.
// Saved through the existing rate-limited enquiry intake as a quote request.
const ENQUIRY_FIELDS = new Set(['requestId', 'name', 'business', 'contact', 'quantity', 'setId', 'deliveryBy', 'vat', 'logoCard', 'note', 'consent', 'website']);

export function giftEnquiryInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
      || Object.keys(input).some(key => !ENQUIRY_FIELDS.has(key))) throw new Error('invalid_request');
  if (input.consent !== true) throw new Error('consent_required');
  const quantity = Number(input.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > GIFT_ENQUIRY_MAX_BOXES) throw new Error('invalid_request');
  const setId = input.setId === undefined || input.setId === '' ? '' : String(input.setId);
  if (setId && !/^[a-z0-9-]{1,120}$/u.test(setId)) throw new Error('invalid_request');
  const deliveryBy = dateField(input.deliveryBy);
  const customerNote = clean(input.note, GIFT_ENQUIRY_NOTE_LIMIT);
  const note = [
    '[Quà tặng doanh nghiệp]',
    `Số hộp: ${quantity}`,
    setId ? `Hộp: ${setId}` : 'Hộp: cần tư vấn',
    deliveryBy && `Cần nhận trước: ${formatGiftDate(deliveryBy)}`,
    input.vat === true && 'Cần hóa đơn VAT',
    input.logoCard === true && 'Muốn thiệp/nhãn mang tên đơn vị',
    customerNote && `Lời nhắn: ${customerNote}`,
  ].filter(Boolean).join(' | ');
  if (note.length > 700) throw new Error('invalid_request');
  return {
    requestId: input.requestId, name: input.name, business: input.business ?? '', contact: input.contact,
    intent: 'quote', note, consent: true, ...(input.website !== undefined ? { website: input.website } : {}),
    attribution: { source: 'website', medium: 'owned', campaign: 'event_contact_v1' },
  };
}
