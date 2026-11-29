import { PAYMENT_BANK_OVERRIDE } from './payment-settings.js';
export const VAT_RATES = [0, 5, 8, 10];
export const RECIPIENTS = { 'hoang-long': 'Hoàng Long · tài khoản cá nhân', 'green-hill': 'Green Hill · tài khoản công ty' };
export function saleAmounts(base, rate = 0) {
  if (base == null || base === '' || !Number.isFinite(Number(base))) return { tax: null, total: null };
  const tax = Math.round(Number(base) * rate / 100);
  return { tax, total: Math.round((Number(base) + tax) * 100) / 100 };
}
export function orderBank(order) {
  if ((order?.paymentRecipient ?? order?.payment_recipient) !== 'green-hill') return PAYMENT_BANK_OVERRIDE;
  return order.paymentBank ?? order.payment_bank ?? null;
}
