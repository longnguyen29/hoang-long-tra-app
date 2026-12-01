import { parseRetailCart, RETAIL_CART_MAX } from './retail-cart.js';
import { retailOrderLines, retailOptions } from './retail-catalog.js';
import { retailVolumeBenefits } from './retail-volume-policy.js';

// Keep international buyers and email-based enquiries compatible while rejecting
// clearly unusable delivery contacts. Do not rewrite contact values or receipts.
export function validRetailContact(value) {
  if (typeof value !== "string") return false;
  const contact = value.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) return true;
  if (!/^\+?[\d\s().-]+$/.test(contact)) return false;
  const digits = contact.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}

export function validateRetailCheckout(payload) {
  if (!payload || typeof payload !== 'object' || !payload.cart || Array.isArray(payload.cart) || typeof payload.cart !== 'object') throw new Error('invalid_checkout');
  const entries = Object.entries(payload.cart);
  const cart = parseRetailCart(payload.cart);
  if (!entries.length || entries.length > 50 || Object.keys(cart).length !== entries.length || entries.some(([, qty]) => !Number.isInteger(qty) || qty < 1 || qty > RETAIL_CART_MAX)) throw new Error('invalid_checkout');
  if (!Array.isArray(payload.expectedLines) || payload.expectedLines.length !== entries.length || new Set(payload.expectedLines.map(item => item?.key)).size !== entries.length) throw new Error('invalid_checkout');
  const input = payload.customer;
  const customer = {};
  for (const [key, limit, required] of [['name', 180, true], ['contact', 240, true], ['address', 1000, true], ['tax', 80, false], ['note', 3000, false]]) {
    if (input?.[key] !== undefined && typeof input[key] !== 'string') throw new Error('invalid_checkout');
    const value = (input?.[key] || '').trim();
    if (value.length > limit || (required && !value)) throw new Error('invalid_checkout');
    customer[key] = value;
  }
  if (!validRetailContact(customer.contact)) throw new Error('invalid_checkout');
  if (input?.consent !== true || !['qr', 'cash'].includes(input?.payment) || typeof payload.expectedTotal !== 'number' || !Number.isFinite(payload.expectedTotal) || payload.expectedTotal <= 0) throw new Error('invalid_checkout');
  customer.payment = input.payment;
  return { cart, customer, expectedTotal: payload.expectedTotal };
}

export function prepareRetailCheckout(payload, products) {
  const { cart, customer, expectedTotal } = validateRetailCheckout(payload);
  const lines = retailOrderLines(cart, products);
  const options = products.flatMap(retailOptions);
  for (const key of Object.keys(cart)) {
    const expected = payload.expectedLines.find(item => item?.key === key);
    const current = options.find(item => item.key === key);
    if (!expected || expected.unit !== current?.unit || expected.weight !== current?.weight || expected.packing !== (current?.product.packSize || '')) throw new Error('cart_changed');
    if (expected.price !== current.price) throw new Error('price_changed');
  }
  if (lines.some(line => products.find(product => product.id === line.productId)?.line === 'sample')) throw new Error('cart_changed');
  const benefits = retailVolumeBenefits(Object.entries(cart).map(([key, qty]) => ({ ...options.find(option => option.key === key), qty })));
  const total = benefits.total;
  if (Math.abs(total - expectedTotal) > 0.01) throw new Error('price_changed');
  return { lines, total, customer, benefits, count: lines.reduce((sum, line) => sum + line.qty, 0) };
}
