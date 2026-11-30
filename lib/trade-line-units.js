import { catalogSellingUnit, sellingUnitLabel, SUPPORTED_SELLING_UNITS, validSaleQuantity } from './selling-units.js';

export const tradeMassUnit = unit => ['kg', 'g', 't', 'ton', 'tons'].includes(unit);

export function tradeProductOptions(products) {
  return products.flatMap(product => product.variants?.length
    ? product.variants.map(variant => ({ key: `${product.id}__${variant.weight}`, productId: product.id, weight: variant.weight, name: product.name, photoUrl: product.photoUrl, price: variant.price ?? '', unit: catalogSellingUnit(product, variant.weight) }))
    : [{ key: product.id, productId: product.id, weight: null, name: product.name, photoUrl: product.photoUrl, price: product.price ?? '', unit: catalogSellingUnit(product) }]);
}

// Agreed quantities/prices keep their recorded basis. Selecting a new product
// starts from its actual sale unit; changing that basis must not convert money.
export function selectTradeProduct(line, product, agreedRule = null, agreementId = null, quantityKey = 'qty') {
  return {
    ...line, saved: undefined, priceMinimumQty: agreedRule?.minimum_quantity ?? '', priceMinimumUnit: agreedRule?.unit || '', kgPerCarton: '', productKey: product?.key || '',
    unit: SUPPORTED_SELLING_UNITS.includes(agreedRule?.unit) ? agreedRule.unit : product?.unit || '',
    price: agreedRule?.price ?? product?.price ?? '',
    [quantityKey]: agreedRule?.minimum_quantity ?? line[quantityKey],
    priceAgreementId: agreedRule ? agreementId : null,
  };
}

function checkedLine(line, products, quantityKey) {
  const product = products.find(item => item.key === line.productKey);
  if (!product) throw new Error('trade_product_required');
  const unit = line.unit || product.unit;
  const qty = Number(line[quantityKey]);
  if (!SUPPORTED_SELLING_UNITS.includes(unit) || !validSaleQuantity(qty, unit, 'wholesale')) throw new Error('trade_quantity_invalid');
  // A blank price is unknown, while an explicitly entered zero is a real price.
  if (line.price === '' || line.price == null || !Number.isFinite(Number(line.price)) || Number(line.price) < 0) throw new Error('trade_price_required');
  return { product, unit, qty, price: Number(line.price) };
}

const named = product => product.weight
  ? { vi: `${product.name.vi || product.name.en} (${product.weight})`, en: `${product.name.en || product.name.vi} (${product.weight})` }
  : product.name;

// Quotes may be presented per carton. Orders and inventory retain their existing kg basis.
export function quotedLine(line) {
  if (!line.carton) return line;
  return { ...line, qty: line.carton.count, unit: 'thùng', price: line.carton.price };
}

export function editQuoteLine(saved) {
  const shown = quotedLine(saved);
  return {
    id: crypto.randomUUID(), productKey: saved.weight ? saved.productId + '__' + saved.weight : saved.productId,
    qty: shown.qty, unit: shown.unit, price: shown.price, kgPerCarton: saved.carton?.kg ?? '',
    priceMinimumQty: saved.priceMinimum?.qty ?? '', priceMinimumUnit: saved.priceMinimum?.unit || '',
    priceAgreementId: saved.priceAgreementId, saved,
  };
}

export function quotePriceBasis(line) {
  return line.carton ? 'thùng (' + new Intl.NumberFormat('vi-VN').format(line.carton.kg) + ' kg)' : sellingUnitLabel(line.unit);
}

export function quoteQuantityLabel(line) {
  const display = quotedLine(line);
  const qty = new Intl.NumberFormat('vi-VN').format(display.qty);
  const unit = sellingUnitLabel(display.unit);
  return line.carton ? qty + ' thùng · ' + new Intl.NumberFormat('vi-VN').format(line.carton.kg) + ' kg/thùng' : qty + ' ' + unit;
}

export function priceMinimumLabel(line) {
  const minimum = line.priceMinimum;
  if (!minimum) return '';
  return 'Áp dụng từ ' + new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 6 }).format(minimum.qty) + ' ' + sellingUnitLabel(minimum.unit);
}

export function buildTradeQuoteLines(lines, products) {
  if (!lines.length) throw new Error('trade_product_required');
  return lines.map(line => {
    const saved = line.saved;
    const carton = line.unit === 'thùng';
    const { product, unit, qty, price } = checkedLine(carton ? { ...line, unit: 'kg' } : line, products, 'qty');
    const kg = Number(line.kgPerCarton);
    if (carton && (!Number.isSafeInteger(qty) || !Number.isFinite(kg) || kg <= 0 || !Number.isFinite(kg * qty) || !Number.isFinite(price / kg))) throw new Error('invalid_carton');

    let priceMinimum;
    if (line.priceMinimumQty != null && line.priceMinimumQty !== '') {
      const minimumUnit = line.priceMinimumUnit || line.unit || product.unit;
      const minimumQty = Number(line.priceMinimumQty);
      if (![...SUPPORTED_SELLING_UNITS, 'thùng'].includes(minimumUnit) || !validSaleQuantity(minimumQty, minimumUnit, 'wholesale')) throw new Error('invalid_price_minimum');
      priceMinimum = { qty: minimumQty, unit: minimumUnit };
    }

    return { productId: product.productId, weight: product.weight, name: saved?.name ?? named(product), qty: carton ? Number((qty * kg).toPrecision(15)) : qty, unit, price: carton ? price / kg : price,
      ...(priceMinimum ? { priceMinimum } : {}),
      ...(carton ? { carton: { count: qty, kg, price } } : {}),
      ...((saved?.photoUrl || product.photoUrl) ? { photoUrl: saved?.photoUrl || product.photoUrl } : {}),
      ...(line.priceAgreementId ? { priceAgreementId: line.priceAgreementId } : {}) };
  });
}

export function buildTradePriceRules(lines, products) {
  if (!lines.length) throw new Error('trade_product_required');
  return lines.map((line, index) => {
    const { product, unit, qty, price } = checkedLine(line, products, 'minimum_quantity');
    return { product_id: product.productId, variant_weight: product.weight || '', product_name: named(product),
      unit, minimum_quantity: qty, price, sort_order: index };
  });
}
