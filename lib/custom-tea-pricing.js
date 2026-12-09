// Reference prices for the custom tea builder (/dat-tra-rieng). VND.
// EDIT THESE NUMBERS — they are what customers see as "giá tham khảo".
// [anchor] = taken from owner-confirmed prices (lib/export-teas.js, 14/10/2026)
//            or the live retail catalogue on 09/12/2026.
// [est]    = estimate by interpolation; the owner should confirm.

// Base tea per kg at the "1 tôm 2 lá" standard.
export const BASE_PER_KG = Object.freeze({
  // Owner, 09/12/2026: every tea type starts at 150,000 ₫/kg on the website.
  midland: { green: 150000, black: 150000, white: 150000 },
  shan: { green: 225000 /* anchor: Lục Trà Shan Mộc retail */, black: 250000 /* est */, white: 700000 /* est */ },
  ancient: { green: 500000 /* anchor: Lục Trà Shan reserve retail */, black: 600000 /* est */, white: 2200000 /* est: Bạch Mẫu Đơn 3.5M at 1 tôm 1 lá ÷ 1.6 */ },
});

// Owner, 09/12/2026: no configuration's tea price goes below this per kg.
export const STARTING_PRICE_PER_KG = 150000;

// Owner, 09/12/2026: small packs cost more per kg, large packs less. Applied to tea + scenting. est %
export const SIZE_FACTOR = Object.freeze({ "50g": 1.2, "100g": 1.1, "250g": 1, "500g": 0.95, "1kg": 0.9, bulk: 0.85 });

// Multiplier by plucking standard (finer picking = fewer kg per day).
export const PLUCK_FACTOR = Object.freeze({ bud: 3, bud1: 1.6, bud2: 1, bud3: 0.8 }); // est
export const SEASON_FACTOR = Object.freeze({ spring: 1.15, summer: 1, autumn: 1.05, any: 0.95 }); // est
export const SHAPE_FACTOR = Object.freeze({ curl: 1, straight: 1.05, ball: 1.1, broken: 0.85, fannings: 0.75 }); // est
export const DRYING_FACTOR = Object.freeze({ charcoal: 1.08, hotair: 1, pan: 1.12, sun: 1, wood: 1 }); // est
export const DRYING_ADD_PER_KG = Object.freeze({ wood: 5000 /* anchor: Hồng Trà Khói 90k vs OP1 85k */ });
export const EXTRA_DRY_BELOW = 4.5;     // moisture % below which extra drying is charged
export const EXTRA_DRY_FACTOR = 1.03;   // est

// Scenting: cost per kg of tea for ONE infusion at the flower's default ratio (SCENTS[].ratio).
// Scales linearly with ratio and number of infusions; longer infusions cost a little more labour.
export const FLOWER_PER_INFUSION = Object.freeze({
  lotus: 4500000,     // anchor: Trà Gạo Sen 3 lần 15M/kg, 7 lần 30M/kg ≈ 4.2–4.8M per infusion
  magnolia: 25000,    // anchor: Lục Trà Ngọc Lan 250k vs Shan Mộc 225k; export 105k vs 80k
  jasmine: 60000,     // est
  pomelo: 80000,      // est
  chrysanthemum: 40000, // est
  rose: 50000,        // est
});
export const INFUSION_HOURS_BASE = 12;
export const hoursFactor = hours => 0.85 + hours / 80; // 4h → 0.9, 12h → 1.0, 24h → 1.15 (est)

// Packaging per pack, by pack size; bulk per kg. All est.
export const PACK_COST = Object.freeze({
  kraft: { "50g": 6000, "100g": 7000, "250g": 9000, "500g": 12000, "1kg": 16000 },
  tin: { "50g": 25000, "100g": 30000, "250g": 40000, "500g": 55000, "1kg": 75000 },
  gift: { "50g": 120000, "100g": 150000, "250g": 180000, "500g": 220000, "1kg": 280000 },
  teabag: { "50g": 20000, "100g": 35000, "250g": 75000, "500g": 140000, "1kg": 270000 }, // 2 g bags + box
  bulk: 1500, // per kg
});
export const LABEL_SETUP = 1500000; // one-off private label design/plate, est
export const LABEL_PER_PACK = 1000; // est

// Volume discount on tea (not on packaging), by order kg. est
export const VOLUME_DISCOUNT = Object.freeze([[1000, 0.15], [200, 0.1], [50, 0.05], [0, 0]]);

const grams = size => (size === "1kg" ? 1000 : parseInt(size, 10));

export function estimatePrice(spec, scentDefaultRatio = 100) {
  const base = BASE_PER_KG[spec.tree]?.[spec.style] ?? 0;
  const leafFactor = (PLUCK_FACTOR[spec.pluck] ?? 1) * (SEASON_FACTOR[spec.season] ?? 1) * (SHAPE_FACTOR[spec.shape] ?? 1)
    * (DRYING_FACTOR[spec.drying] ?? 1) * (spec.moisture < EXTRA_DRY_BELOW ? EXTRA_DRY_FACTOR : 1);
  const tea = base * leafFactor + (DRYING_ADD_PER_KG[spec.drying] ?? 0);
  const scent = spec.scent === "none" ? 0
    : (FLOWER_PER_INFUSION[spec.scent] ?? 0) * (spec.ratio / scentDefaultRatio) * spec.infusions * hoursFactor(spec.hours);
  const discountRate = VOLUME_DISCOUNT.find(([kg]) => spec.quantity >= kg)[1];
  const sizeFactor = SIZE_FACTOR[spec.size] ?? 1;
  const teaAndScent = Math.max(STARTING_PRICE_PER_KG, (tea + scent) * sizeFactor * (1 - discountRate));
  const packs = spec.pack === "bulk" ? 0 : Math.ceil((spec.quantity * 1000) / grams(spec.size));
  const packPerKg = spec.pack === "bulk" ? PACK_COST.bulk : (PACK_COST[spec.pack]?.[spec.size] ?? 0) * (1000 / grams(spec.size));
  const labelPerKg = spec.label && packs ? LABEL_PER_PACK * (1000 / grams(spec.size)) : 0;
  const perKg = teaAndScent + packPerKg + labelPerKg;
  const setup = spec.label ? LABEL_SETUP : 0;
  const total = perKg * spec.quantity + setup;
  const round = n => Math.round(n / 1000) * 1000;
  return {
    perKg: round(perKg),
    perPack: packs ? round(perKg * grams(spec.size) / 1000) : null,
    packs,
    total: round(total),
    lines: {
      tea: round(tea), scent: round(scent), sizeFactor, size: round((tea + scent) * (sizeFactor - 1)),
      discountRate, discount: round((tea + scent) * sizeFactor * discountRate),
      floor: teaAndScent === STARTING_PRICE_PER_KG,
      packaging: round(packPerKg), label: round(labelPerKg), setup,
    },
  };
}
