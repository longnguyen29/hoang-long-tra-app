import { RETAIL_CART_MAX } from './retail-cart.js';
import { retailOptionGrams } from './retail-volume-policy.js';
import { retailProductFacts } from './retail-catalog.js';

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

// Start with the selected tea, then prioritize a distinct tea and a distinct
// tea family, comparable net weight, and the supplied catalogue order. Never
// imply a gift, a special price, or invent a pack that is not available.
export function defaultCampaignMix(active, options) {
  if (!active?.orderable) return [];
  const chosen = [];
  const grams = retailOptionGrams(active);
  const groups = new Set();
  const products = new Set();
  const rank = new Map(options.map((o,i)=>[o.key,i]));
  for (let i=0;i<3;i++) {
    const available = options.filter(o=>campaignSelection([...chosen,o.key].map(key=>({key,qty:1})),options));
    if (!available.length) break;
    const score = o => {
      const weight=retailOptionGrams(o);
      return [products.has(o.product.id)?1:0, groups.has(retailProductFacts(o.product).groupId)?1:0, grams>0&&weight>0?Math.abs(Math.log(weight/grams)):10, rank.get(o.key)];
    };
    available.sort((a,b)=>{const aa=score(a),bb=score(b);for(let j=0;j<aa.length;j++)if(aa[j]!==bb[j])return aa[j]-bb[j];return 0;});
    const next = i===0&&available.some(o=>o.key===active.key)?active:available[0];
    chosen.push(next.key);
    products.add(next.product.id);
    groups.add(retailProductFacts(next.product).groupId);
  }
  return chosen;
}
