// Custom tea order ("Đặt trà theo yêu cầu"): every choice a buyer can make,
// plus the pure functions that turn a spec into visuals and a CRM note.
// Shared by the browser builder and the server route, so both validate the same way.

export const TEA_STYLES = Object.freeze([
  { id: "green", vi: "Lục trà", en: "Green", oxidation: [0, 10], default: 3, note: { vi: "Sao diệt men ngay, giữ màu xanh và vị tươi.", en: "Fixed straight after picking for a fresh, green cup." } },
  { id: "white", vi: "Bạch trà", en: "White", oxidation: [5, 20], default: 12, note: { vi: "Chỉ làm héo và sấy nhẹ, búp phủ lông tuyết.", en: "Only withered and gently dried; downy buds." } },
  { id: "yellow", vi: "Hoàng trà", en: "Yellow", oxidation: [10, 25], default: 15, note: { vi: "Ủ vàng sau khi sao, vị êm, ít chát.", en: "Lightly smothered after fixing; mellow, low astringency." } },
  { id: "oolong", vi: "Ô long", en: "Oolong", oxidation: [20, 70], default: 40, note: { vi: "Lên men một phần, hương hoa đến mật.", en: "Partly oxidised, floral to honeyed." } },
  { id: "black", vi: "Hồng trà", en: "Black", oxidation: [80, 100], default: 92, note: { vi: "Lên men hoàn toàn, nước đỏ, hương mật.", en: "Fully oxidised, red liquor, honey notes." } },
  { id: "dark", vi: "Trà ủ (hắc trà)", en: "Dark / aged", oxidation: [85, 100], default: 95, note: { vi: "Ủ vi sinh sau chế biến, vị trầm, êm.", en: "Post-fermented; deep, smooth, earthy." } },
]);

export const PLUCKS = Object.freeze([
  { id: "bud", vi: "1 tôm", en: "Bud only", leaves: 0 },
  { id: "bud1", vi: "1 tôm 1 lá", en: "Bud + 1 leaf", leaves: 1 },
  { id: "bud2", vi: "1 tôm 2 lá", en: "Bud + 2 leaves", leaves: 2 },
  { id: "bud3", vi: "1 tôm 3 lá", en: "Bud + 3 leaves", leaves: 3 },
]);

export const TREES = Object.freeze([
  { id: "ancient", vi: "Shan Tuyết cổ thụ", en: "Ancient Shan Tuyết", hint: { vi: "Cây trên 100 năm, Hoàng Su Phì", en: "100+ year trees, Hoàng Su Phì" } },
  { id: "shan", vi: "Shan Tuyết vùng cao", en: "Highland Shan Tuyết", hint: { vi: "Cây Shan trồng trên núi cao", en: "Cultivated Shan on high slopes" } },
  { id: "midland", vi: "Chè trung du", en: "Midland tea", hint: { vi: "Vị đậm, giá mềm hơn", en: "Bolder, lower cost" } },
]);

export const SEASONS = Object.freeze([
  { id: "spring", vi: "Vụ xuân", en: "Spring" },
  { id: "summer", vi: "Vụ hè", en: "Summer" },
  { id: "autumn", vi: "Vụ thu", en: "Autumn" },
  { id: "any", vi: "Theo lô sẵn có", en: "Best available lot" },
]);

export const SHAPES = Object.freeze([
  { id: "curl", vi: "Xoăn móc câu", en: "Hooked curl" },
  { id: "straight", vi: "Cánh thẳng", en: "Straight leaf" },
  { id: "ball", vi: "Viên tròn", en: "Rolled ball" },
  { id: "broken", vi: "Cánh gãy (pha chế)", en: "Broken (for brewing bars)" },
  { id: "fannings", vi: "Vụn mịn (túi lọc)", en: "Fannings (tea bags)" },
]);

export const DRYING = Object.freeze([
  { id: "charcoal", vi: "Sấy than hoa", en: "Charcoal", smoke: 0.35 },
  { id: "hotair", vi: "Sấy khí nóng", en: "Hot air", smoke: 0 },
  { id: "pan", vi: "Sao chảo thủ công", en: "Hand pan-fired", smoke: 0.12 },
  { id: "sun", vi: "Phơi nắng", en: "Sun-dried", smoke: 0 },
  { id: "wood", vi: "Hun khói gỗ", en: "Wood-smoked", smoke: 0.9 },
]);

export const SCENTS = Object.freeze([
  { id: "none", vi: "Nguyên vị", en: "Unscented" },
  { id: "lotus", vi: "Ướp sen", en: "Lotus" },
  { id: "jasmine", vi: "Ướp nhài", en: "Jasmine" },
  { id: "magnolia", vi: "Ướp ngọc lan", en: "Magnolia" },
  { id: "pomelo", vi: "Hoa bưởi", en: "Pomelo blossom" },
]);

export const PACKS = Object.freeze([
  { id: "bulk", vi: "Bao PP/PE 20–35 kg", en: "Bulk sack 20–35 kg" },
  { id: "kraft", vi: "Túi kraft zip", en: "Kraft zip pouch" },
  { id: "tin", vi: "Lon thiếc", en: "Tin canister" },
  { id: "gift", vi: "Hộp quà", en: "Gift box" },
  { id: "teabag", vi: "Túi lọc", en: "Tea bags" },
]);
export const PACK_SIZES = Object.freeze(["50g", "100g", "250g", "500g", "1kg"]);

export const LIMITS = Object.freeze({
  roast: [0, 100], moisture: [3, 8], quantity: [1, 5000],
});

export const DEFAULT_SPEC = Object.freeze({
  style: "black", oxidation: 92, pluck: "bud2", tree: "ancient", season: "spring", shape: "curl",
  drying: "charcoal", roast: 35, moisture: 5, scent: "none", pack: "kraft", size: "100g", quantity: 20, label: false,
});

const byId = (list, id) => list.find(item => item.id === id);
const clamp = (n, [lo, hi]) => Math.min(hi, Math.max(lo, n));
const mix = (a, b, t) => a + (b - a) * t;

// Accepts anything; returns a complete, in-range spec or throws "invalid_request".
export function normalizeSpec(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("invalid_request");
  const pick = (list, key) => { if (!byId(list, raw[key])) throw new Error("invalid_request"); return raw[key]; };
  const num = (key, range) => { const n = Number(raw[key]); if (!Number.isFinite(n)) throw new Error("invalid_request"); return clamp(Math.round(n * 10) / 10, range); };
  const style = byId(TEA_STYLES, pick(TEA_STYLES, "style"));
  const spec = {
    style: style.id, oxidation: Math.round(num("oxidation", style.oxidation)), pluck: pick(PLUCKS, "pluck"), tree: pick(TREES, "tree"),
    season: pick(SEASONS, "season"), shape: pick(SHAPES, "shape"), drying: pick(DRYING, "drying"), roast: Math.round(num("roast", LIMITS.roast)),
    moisture: num("moisture", LIMITS.moisture), scent: pick(SCENTS, "scent"), pack: pick(PACKS, "pack"),
    size: raw.pack === "bulk" ? "bulk" : (PACK_SIZES.includes(raw.size) ? raw.size : (() => { throw new Error("invalid_request"); })()),
    quantity: Math.round(num("quantity", LIMITS.quantity)), label: raw.label === true,
  };
  return spec;
}

// Switching style keeps oxidation inside that style's range.
export function withStyle(spec, styleId) {
  const style = byId(TEA_STYLES, styleId) || TEA_STYLES[0];
  const inRange = spec.oxidation >= style.oxidation[0] && spec.oxidation <= style.oxidation[1];
  return { ...spec, style: style.id, oxidation: inRange ? spec.oxidation : style.default };
}

// Everything the visual needs, derived from the spec. Colours are OKLCH strings.
export function teaVisual(spec) {
  const ox = spec.oxidation / 100;
  const roast = spec.roast / 100;
  const smoke = byId(DRYING, spec.drying)?.smoke ?? 0;
  const dark = spec.style === "dark";
  // Dry leaf: jade green → olive → mahogany → near-black.
  const leafL = mix(58, 26, Math.min(1, ox * 0.85 + roast * 0.25));
  const leafC = mix(0.11, 0.05, ox);
  const leafH = mix(135, 45, Math.min(1, ox * 1.1));
  // Liquor: pale gold → amber → ruby → deep brown.
  const cupL = Math.max(28, mix(90, 40, Math.min(1, ox * 0.8 + roast * 0.25 + (dark ? 0.15 : 0))));
  const cupC = mix(0.09, 0.15, Math.min(1, ox + roast * 0.3)) - (dark ? 0.03 : 0);
  const cupH = mix(100, 40, Math.min(1, ox * 1.05 + roast * 0.2));
  const fresh = Math.max(0, 1 - ox * 1.2 - roast * 0.5);
  const scented = spec.scent !== "none";
  const flavour = {
    fresh: Math.round(100 * fresh),
    floral: Math.round(100 * Math.min(1, (scented ? 0.55 : 0) + (ox > 0.2 && ox < 0.7 ? 0.45 : 0.15) + (spec.pluck === "bud" ? 0.15 : 0))),
    honey: Math.round(100 * Math.min(1, ox * 0.8 + (spec.tree === "ancient" ? 0.15 : 0))),
    roasted: Math.round(100 * Math.min(1, roast * 0.8 + smoke * 0.6)),
    body: Math.round(100 * Math.min(1, 0.25 + ox * 0.35 + (PLUCKS.findIndex(p => p.id === spec.pluck)) * 0.12 + (spec.shape === "broken" || spec.shape === "fannings" ? 0.25 : 0) + (dark ? 0.2 : 0))),
  };
  // Moisture: below 5% keeps aroma longest; above 7% risks mould in storage.
  const shelf = spec.moisture <= 5 ? "long" : spec.moisture <= 6.5 ? "normal" : "short";
  return {
    leaf: `oklch(${leafL.toFixed(1)}% ${leafC.toFixed(3)} ${leafH.toFixed(0)})`,
    leafEdge: `oklch(${Math.max(14, leafL - 12).toFixed(1)}% ${leafC.toFixed(3)} ${leafH.toFixed(0)})`,
    cup: `oklch(${cupL.toFixed(1)}% ${Math.max(0.03, cupC).toFixed(3)} ${cupH.toFixed(0)})`,
    downy: spec.style === "white" || spec.pluck === "bud",
    smoke: Math.min(1, smoke + roast * 0.3),
    flavour, shelf,
  };
}

const label = (list, id) => byId(list, id)?.vi || id;
// Compact spec for the CRM note (event-enquiry notes are capped at 700 chars).
export function specNote(spec, page = "/dat-tra-rieng") {
  return [
    "[tra-theo-yeu-cau]",
    `${label(TEA_STYLES, spec.style)} lên men ${spec.oxidation}%`,
    `${label(TREES, spec.tree)}, ${label(PLUCKS, spec.pluck)}, ${label(SEASONS, spec.season)}`,
    `Dáng: ${label(SHAPES, spec.shape)}`,
    `Sấy: ${label(DRYING, spec.drying)}, độ rang ${spec.roast}/100, ẩm ${spec.moisture}%`,
    `Hương: ${label(SCENTS, spec.scent)}`,
    `Gói: ${label(PACKS, spec.pack)}${spec.size === "bulk" ? "" : " " + spec.size}${spec.label ? ", in nhãn riêng" : ""}`,
    `SL: ${spec.quantity} kg`,
    `Trang: ${page}`,
  ].join(" | ");
}

export function specLabels(spec, lang = "vi") {
  const l = (list, id) => byId(list, id)?.[lang] || id;
  return {
    style: l(TEA_STYLES, spec.style), pluck: l(PLUCKS, spec.pluck), tree: l(TREES, spec.tree), season: l(SEASONS, spec.season),
    shape: l(SHAPES, spec.shape), drying: l(DRYING, spec.drying), scent: l(SCENTS, spec.scent), pack: l(PACKS, spec.pack),
  };
}
