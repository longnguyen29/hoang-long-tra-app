import { PAYMENT_BANK_OVERRIDE } from './payment-settings.js';

export function paymentQrUrl(reference, amount) {
  const params = new URLSearchParams({ bank: PAYMENT_BANK_OVERRIDE.bin, account: PAYMENT_BANK_OVERRIDE.accountNumber });
  if (reference) params.set('reference', reference);
  if (amount != null) params.set('amount', String(Math.round(amount)));
  return '/api/payment-qr?' + params;
}
