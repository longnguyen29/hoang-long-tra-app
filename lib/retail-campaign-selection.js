import { RETAIL_CART_MAX } from './retail-cart.js';

// Resolve an explicit selection against the current catalogue. No pricing or
// stock from the browser's draft is trusted. Duplicate pack keys are combined.
export function campaignSelection(entries, options, existing = {}) {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > 100) return null;
  const map = new Map(options.map(o => [o.key, o]));
  const quantities = new Map();
  for (const entry of entries) {
    const option = map.get(entry?.key);
    if (!option?.orderable || !Number.isInteger(entry.qty) || entry.qty < 1) return null;
    const qty = (quantities.get(option.key) || 0) + entry.qty;
    const inCart = Number(existing[option.key] || 0);
    if (qty + inCart > RETAIL_CART_MAX || (option.stock != null && qty + inCart > option.stock)) return null;
    quantities.set(option.key, qty);
  }
  const lines = [...quantities].map(([key, qty]) => ({...map.get(key), qty}));
  return { cart:Object.fromEntries(quantities), lines };
}
