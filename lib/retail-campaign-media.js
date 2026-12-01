import { retailOptionGrams, RETAIL_VOLUME_POLICY } from './retail-volume-policy.js';

// Exact public catalogue copies listed in public/export/README.md.
// These are the named teas, not evidence of the current batch or packaging.
const ARCHIVE = {
  'hong-tra-shan-mat': '/export/core-hong-tra-shan-mat.jpeg',
  'hong-tra-shan-khoi': '/export/core-hong-tra-shan-khoi.jpeg',
  'luc-tra-shan-moc': '/export/core-luc-tra-shan-moc.jpeg',
  'luc-tra-ngoc-lan': '/export/core-luc-tra-ngoc-lan.jpeg',
};

export function campaignPhotoSources(product) {
  const archive = ARCHIVE[product?.id];
  return [...new Set([product?.photoUrl, archive].filter(url => typeof url === 'string' && url.trim()))];
}

// Compare only actual, orderable pack prices of the exact same tea. The price
// per kg is a normalization, not a new SKU, promotion or former selling price.
export function campaignPackValue(option, options = []) {
  const grams = retailOptionGrams(option);
  if (!option?.orderable || !(grams > 0) || !(option.price > 0)) return null;
  const perKg = Math.round(option.price * 1000 / grams);
  const smaller = options.filter(other => other?.orderable && other.product?.id === option.product?.id && other.price > 0 && retailOptionGrams(other) > 0 && retailOptionGrams(other) < grams);
  const comparable = smaller.filter(other => {
    const count = grams / retailOptionGrams(other);
    return Number.isInteger(count) && (other.stock == null || other.stock >= count);
  });
  const comparablePrice = comparable.reduce((best, other) => Math.min(best, other.price * grams / retailOptionGrams(other)), Infinity);
  const savings = Number.isFinite(comparablePrice) ? Math.max(0, Math.round(comparablePrice - option.price)) : 0;
  return { perKg, savings };
}

export function campaignShippingProgress(benefits) {
  const grams = Math.max(0, Number(benefits?.teaGrams) || 0);
  const goal = RETAIL_VOLUME_POLICY.freeShippingGrams;
  return { percent: Math.min(100, grams / goal * 100), kg: grams / 1000, goalKg: goal / 1000 };
}
