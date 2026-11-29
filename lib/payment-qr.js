import { orderBank } from './sale-terms.js';

export function paymentQrUrl(reference, amount, order) {
  const bank = orderBank(order);
  if (!bank) return '';
  const params = new URLSearchParams({bank: bank.bin, account: bank.accountNumber});
  if ((order?.paymentRecipient ?? order?.payment_recipient) === 'green-hill') {
    params.set('recipient','green-hill');
    params.set('order',order.id);
  }
  if (reference) params.set('reference', reference);
  if (amount != null) params.set('amount', String(Math.round(amount)));
  return '/api/payment-qr?' + params;
}
