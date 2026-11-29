import { canOpenStaffPage } from "./staff-workspace.js";

export const MAX_INFUSIONS = 100;
export const INFUSION_FIELDS = [
  { key: "color", label: "Màu nước", options: ["Vàng xanh", "Vàng nhạt", "Vàng óng", "Hổ phách", "Đỏ cam", "Đỏ đồng", "Nâu đỏ", "Nâu sẫm", "Sáng trong", "Hơi đục"] },
  { key: "aroma", label: "Hương", options: ["Hoa lài", "Hoa sen", "Hoa ngọc lan", "Hoa rừng", "Mật ong", "Long nhãn", "Trái cây chín", "Thảo mộc", "Ngũ cốc rang", "Khói gỗ", "Gỗ lâu năm", "Mùi kho"] },
  { key: "taste", label: "Vị và hậu vị", options: ["Ngọt nhẹ", "Đắng nhẹ", "Đắng gắt", "Chua nhẹ", "Chát dịu", "Chát mạnh", "Đậm vị", "Mỏng vị", "Tròn vị", "Hậu ngọt", "Hậu the mát", "Hậu dài"] },
];
export const isTastingId = value => typeof value === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);
export const canReviewTastings = staff => ["admin", "manager"].includes(staff?.role) && canOpenStaffPage(staff, "/admin/pipeline");

export function newTasting() {
  return { id: crypto.randomUUID(), tea: "", notes: "", infusions: [], sealed: false };
}

export function addInfusion(sheet) {
  if (sheet.infusions.length >= MAX_INFUSIONS) throw new Error("Phiếu đã đủ 100 lượt nước.");
  const infusion = { id: crypto.randomUUID(), at: new Date().toISOString(), seconds: "", color: "", aroma: "", taste: "" };
  return { ...sheet, infusions: [...sheet.infusions, infusion] };
}

const textWithin = (value, limit) => typeof value === "string" && value.length <= limit;
// Legacy drafts contain free text. Keep the original text intact under “Khác”.
export function sensorySelection(value, options) {
  if (typeof value !== "string") return value;
  if (options.includes(value)) return { selected: [value], other: null };
  return { selected: [], other: value || null };
}

function validSensory(value, options) {
  if (typeof value === "string") return textWithin(value, 600);
  return value && Array.isArray(value.selected) && value.selected.length <= options.length &&
    value.selected.every(choice => options.includes(choice)) &&
    new Set(value.selected).size === value.selected.length &&
    (value.other === null || textWithin(value.other, 600));
}

// Keep the readable summary for existing customer-profile clients and preserve the individual choices.
export function submittedInfusion(row) {
  const result = { id: row.id, at: row.at, seconds: row.seconds };
  for (const { key } of INFUSION_FIELDS) {
    const value = row[key];
    if (typeof value === "string") {
      result[key] = value;
    } else {
      result.profiles ??= {};
      result.profiles[key] = { selected: value.selected, other: value.other };
      result[key] = [...value.selected, value.other?.trim()].filter(Boolean).join(" · ");
    }
  }
  return result;
}

export function validTasting(sheet, draft = false) {
  if (!isTastingId(sheet?.id) || !textWithin(sheet.tea, 160) || (!draft && !sheet.tea.trim()) || !textWithin(sheet.notes, 3000)) return false;
  const rows = sheet.infusions;
  return Array.isArray(rows) && rows.length > 0 && rows.length <= MAX_INFUSIONS &&
    rows.every(row => isTastingId(row?.id) && typeof row.at === "string" && row.at.length <= 30 && Number.isFinite(Date.parse(row.at)) &&
      typeof row.seconds === "string" && /^\d{0,5}$/.test(row.seconds) && INFUSION_FIELDS.every(f => validSensory(row[f.key], f.options))) &&
    new Set(rows.map(row => row.id)).size === rows.length;
}

export const tastingKey = userId => "hl:tea-tasting:v1:" + userId;
export function readTasting(storage, key) {
  const value = storage.getItem(key);
  if (value === null) return null;
  const sheet = JSON.parse(value);
  if (!validTasting(sheet, true) || typeof sheet.sealed !== "boolean") throw new Error("Không đọc được bản nháp trên thiết bị.");
  return sheet;
}

// Read the latest saved fields before every edit, including changes made in another tab.
export function writeTasting(storage, key, expectedId, update) {
  const current = readTasting(storage, key);
  if ((current?.id ?? null) !== expectedId) throw new Error("Phiếu đã đổi ở tab khác. Mở lại để tiếp tục.");
  const next = update(current);
  if (next) storage.setItem(key, JSON.stringify(next));
  else storage.removeItem(key);
  return next;
}
