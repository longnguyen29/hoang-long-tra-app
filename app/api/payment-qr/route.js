import QRCode from 'qrcode';
import { QRPay } from 'vietnam-qr-pay';
import { PAYMENT_BANK_OVERRIDE as bank } from '../../../lib/payment-settings.js';

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const amount = params.get('amount');
  const purpose = params.get('reference') || '';
  if (params.get('bank') !== bank.bin || params.get('account') !== bank.accountNumber ||
      (amount !== null && !/^[1-9]\d{0,12}$/.test(amount)) ||
      Buffer.byteLength(purpose) > 95 || /[\u0000-\u001f\u007f]/u.test(purpose)) {
    return new Response(null, { status: 400 });
  }
  const payload = QRPay.initVietQR({ bankBin: bank.bin, bankNumber: bank.accountNumber,
    amount: amount || undefined, purpose: purpose || undefined }).build();
  const png = await QRCode.toBuffer(payload, { type: 'png', scale: 16, margin: 5, errorCorrectionLevel: 'M' });
  return new Response(new Uint8Array(png), { headers: {
    'Content-Type': 'image/png', 'Cache-Control': 'private, no-store',
    'Content-Disposition': 'inline; filename="Hoang-Long-QR.png"', 'X-Content-Type-Options': 'nosniff',
  } });
}
