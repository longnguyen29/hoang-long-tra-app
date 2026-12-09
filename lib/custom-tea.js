// Custom tea order ("Đặt trà theo yêu cầu"): every choice a buyer can make,
// plus the pure functions that turn a spec into visuals and a CRM note.
// Shared by the browser builder and the server route, so both validate the same way.

export const TEA_STYLES = Object.freeze([
  { id: "green", vi: "Lục trà", en: "Green", oxidation: [0, 10], default: 3, note: { vi: "Sao diệt men ngay, giữ màu xanh và vị tươi.", en: "Fixed straight after picking for a fresh, green cup." } },
  { id: "white", vi: "Bạch trà", en: "White", oxidation: [5, 20], default: 12, note: { vi: "Chỉ làm héo và sấy nhẹ, búp phủ lông tuyết.", en: "Only withered and gently dried; downy buds." } },
  { id: "black", vi: "Hồng trà", en: "Black", oxidation: [80, 100], default: 92, note: { vi: "Lên men hoàn toàn, nước đỏ, hương mật.", en: "Fully oxidised, red liquor, honey notes." } },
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

// Owner, 09/12/2026: better leaf costs more.
export const GRADES = Object.freeze([
  { id: "premium", vi: "Thượng hạng", en: "Premium", hint: { vi: "Búp đều, nguyên cánh, chọn tay", en: "Even, whole, hand-sorted" } },
  { id: "grade1", vi: "Loại 1", en: "Grade 1", hint: { vi: "Đều cánh, ít vụn", en: "Even leaf, few broken" } },
  { id: "standard", vi: "Tiêu chuẩn", en: "Standard", hint: { vi: "Theo lô sản xuất", en: "Production lot" } },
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
]);

// Owner, 09/12/2026: buyer picks the leaf size; smaller is cheaper, larger costs more.
export const LEAF_SIZES = Object.freeze([
  { id: "large", vi: "Cánh to", en: "Large leaf", hint: { vi: "Nguyên cánh, chọn cánh lớn", en: "Whole, large leaves" } },
  { id: "medium", vi: "Cánh vừa", en: "Medium leaf", hint: { vi: "Nguyên cánh tiêu chuẩn", en: "Standard whole leaf" } },
  { id: "small", vi: "Cánh nhỏ", en: "Small leaf", hint: { vi: "Cánh ngắn, đều", en: "Short, even leaf" } },
  { id: "broken", vi: "Vụn (BOP)", en: "Broken (BOP)", hint: { vi: "Cho quán pha chế, túi lọc tam giác", en: "Brewing bars, pyramid bags" } },
  { id: "dust", vi: "Bụi (dust)", en: "Dust", hint: { vi: "Cho túi lọc bụi", en: "For dust tea bags" } },
]);

export const DRYING = Object.freeze([
  // Owner, 09/12/2026: only machine drying (choose temperature + time) or sun-drying (choose time).
  { id: "machine", vi: "Sấy máy", en: "Machine-dried", hint: { vi: "Chọn nhiệt độ và thời gian", en: "Set temperature and time" } },
  { id: "sun", vi: "Phơi nắng", en: "Sun-dried", hint: { vi: "Phơi tự nhiên, chọn thời gian", en: "Natural sun, set time" } },
]);

export const SCENTS = Object.freeze([
  { id: "none", vi: "Nguyên vị", en: "Unscented", ratio: 0 },
  { id: "lotus", vi: "Sen Tây Hồ", en: "West Lake lotus", ratio: 100, minInfusions: 3, color: "oklch(80% 0.09 0)" },
  { id: "jasmine", vi: "Hoa nhài", en: "Jasmine", ratio: 60, minInfusions: 3, color: "oklch(97% 0.01 95)" },
  { id: "magnolia", vi: "Hoa ngọc lan", en: "Magnolia", ratio: 30, color: "oklch(94% 0.04 85)" },
  { id: "pomelo", vi: "Hoa bưởi", en: "Pomelo blossom", ratio: 40, color: "oklch(96% 0.02 110)" },
  { id: "chrysanthemum", vi: "Hoa cúc", en: "Chrysanthemum", ratio: 20, color: "oklch(85% 0.14 92)" },
  { id: "rose", vi: "Hoa hồng", en: "Rose", ratio: 20, color: "oklch(70% 0.14 10)" },
]);

export const PACKS = Object.freeze([
  { id: "bulk", vi: "Bao PP/PE 20–35 kg", en: "Bulk sack 20–35 kg" },
  { id: "kraft", vi: "Túi kraft zip", en: "Kraft zip pouch" },
  { id: "tin", vi: "Lon thiếc", en: "Tin canister" },
  { id: "gift", vi: "Hộp quà", en: "Gift box" },
  { id: "pyramid", vi: "Túi lọc tam giác", en: "Pyramid tea bags", hint: { vi: "+25.000 ₫/kg", en: "+25,000 ₫/kg" } },
  { id: "dustbag", vi: "Túi lọc bụi", en: "Dust tea bags", hint: { vi: "+20.000 ₫/kg", en: "+20,000 ₫/kg" } },
]);
export const PACK_SIZES = Object.freeze(["50g", "100g", "250g", "500g", "1kg"]);

export const LIMITS = Object.freeze({
  temp: [60, 120], machineHours: [1, 8], sunHours: [4, 48], moisture: [3, 8], quantity: [1, 5000],
  // Flower weight as % of tea weight per infusion; hours per infusion; number of infusions.
  ratio: [10, 150], hours: [4, 24], infusions: [1, 7],
});

export const DEFAULT_SPEC = Object.freeze({
  style: "black", oxidation: 92, pluck: "bud2", tree: "ancient", grade: "grade1", season: "spring", shape: "curl", leafSize: "medium",
  drying: "machine", temp: 90, dryHours: 3, moisture: 5, scent: "none", ratio: 60, hours: 12, infusions: 1,
  pack: "kraft", size: "100g", quantity: 20, label: false,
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
  const scentRule = byId(SCENTS, raw.scent);
  const spec = {
    style: style.id, oxidation: Math.round(num("oxidation", style.oxidation)), pluck: pick(PLUCKS, "pluck"), tree: pick(TREES, "tree"), grade: pick(GRADES, "grade"),
    season: pick(SEASONS, "season"), shape: pick(SHAPES, "shape"), leafSize: pick(LEAF_SIZES, "leafSize"), drying: pick(DRYING, "drying"),
    temp: raw.drying === "machine" ? Math.round(num("temp", LIMITS.temp)) : null,
    dryHours: Math.round(num("dryHours", raw.drying === "machine" ? LIMITS.machineHours : LIMITS.sunHours)),
    moisture: num("moisture", LIMITS.moisture), scent: pick(SCENTS, "scent"),
    ratio: Math.round(num("ratio", LIMITS.ratio)), hours: Math.round(num("hours", LIMITS.hours)), infusions: Math.max(scentRule?.minInfusions || 1, Math.round(num("infusions", LIMITS.infusions))),
    pack: pick(PACKS, "pack"),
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
  // Hotter, longer machine drying toasts the leaf; sun-drying keeps it soft and sweet.
  const roast = spec.drying === "machine" ? Math.min(1, ((spec.temp - 60) / 60) * 0.8 + ((spec.dryHours - 1) / 7) * 0.2) : 0;
  const smoke = 0;
  const sunned = spec.drying === "sun" ? Math.min(1, spec.dryHours / 48) : 0;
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
  const scentStrength = scented ? scentIntensity(spec) : 0;
  const flavour = {
    fresh: Math.round(100 * fresh),
    floral: Math.round(100 * Math.min(1, scentStrength * 0.8 + (spec.style === "white" ? 0.3 : 0.12) + (spec.pluck === "bud" ? 0.1 : 0))),
    honey: Math.round(100 * Math.min(1, ox * 0.8 + (spec.tree === "ancient" ? 0.15 : 0) + sunned * 0.25)),
    roasted: Math.round(100 * Math.min(1, roast * 0.8 + smoke * 0.6)),
    body: Math.round(100 * Math.min(1, 0.25 + ox * 0.35 + (PLUCKS.findIndex(p => p.id === spec.pluck)) * 0.12 + (spec.leafSize === "broken" ? 0.2 : spec.leafSize === "dust" ? 0.3 : 0) + (dark ? 0.2 : 0))),
  };
  // Moisture: below 5% keeps aroma longest; above 7% risks mould in storage.
  const shelf = spec.moisture <= 5 ? "long" : spec.moisture <= 6.5 ? "normal" : "short";
  return {
    leaf: `oklch(${leafL.toFixed(1)}% ${leafC.toFixed(3)} ${leafH.toFixed(0)})`,
    leafEdge: `oklch(${Math.max(14, leafL - 12).toFixed(1)}% ${leafC.toFixed(3)} ${leafH.toFixed(0)})`,
    cup: `oklch(${cupL.toFixed(1)}% ${Math.max(0.03, cupC).toFixed(3)} ${cupH.toFixed(0)})`,
    downy: spec.style === "white" || spec.pluck === "bud",
    smoke: Math.min(1, smoke + roast * 0.3),
    flavour, shelf, scentStrength,
    blossoms: scented ? Math.min(9, 1 + Math.round(scentStrength * 8)) : 0,
    blossomColor: byId(SCENTS, spec.scent)?.color || null,
  };
}

// 0–1: how strongly the flower comes through (ratio × hours × infusions, saturating).
export function scentIntensity(spec) {
  if (spec.scent === "none") return 0;
  const dose = (spec.ratio / 100) * (0.6 + spec.hours / 30) * spec.infusions;
  return Math.min(1, 1 - Math.exp(-dose * 0.9));
}

const label = (list, id) => byId(list, id)?.vi || id;
// Compact spec for the CRM note (event-enquiry notes are capped at 700 chars).
export function specNote(spec, page = "/dat-tra-rieng", price = null) {
  return [
    "[tra-theo-yeu-cau]",
    `${label(TEA_STYLES, spec.style)} lên men ${spec.oxidation}%`,
    `${label(TREES, spec.tree)}, ${label(PLUCKS, spec.pluck)}, ${label(GRADES, spec.grade)}, ${label(SEASONS, spec.season)}`,
    `Dáng: ${label(SHAPES, spec.shape)}, ${label(LEAF_SIZES, spec.leafSize)}`,
    `Sấy: ${label(DRYING, spec.drying)}${spec.drying === "machine" ? ` ${spec.temp}°C` : ""} ${spec.dryHours}h, ẩm ${spec.moisture}%`,
    spec.scent === "none" ? "Hương: Nguyên vị" : `Ướp: ${label(SCENTS, spec.scent)} ${spec.ratio}% hoa/trà, ${spec.hours}h/lần, ${spec.infusions} lần`,
    `Gói: ${label(PACKS, spec.pack)}${spec.size === "bulk" ? "" : " " + spec.size}${spec.label ? ", in nhãn riêng" : ""}`,
    `SL: ${spec.quantity} kg`,
    price ? `Giá tham khảo web: ${Math.round(price.perKg / 1000)}k/kg, tổng ~${Math.round(price.total / 1000)}k` : "",
    `Trang: ${page}`,
  ].filter(Boolean).join(" | ");
}

export function specLabels(spec, lang = "vi") {
  const l = (list, id) => byId(list, id)?.[lang] || id;
  return {
    style: l(TEA_STYLES, spec.style), pluck: l(PLUCKS, spec.pluck), tree: l(TREES, spec.tree), grade: l(GRADES, spec.grade), season: l(SEASONS, spec.season),
    shape: l(SHAPES, spec.shape), leafSize: l(LEAF_SIZES, spec.leafSize), drying: l(DRYING, spec.drying), scent: l(SCENTS, spec.scent), pack: l(PACKS, spec.pack),
  };
}
