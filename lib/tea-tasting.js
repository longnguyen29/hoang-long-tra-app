import { canOpenStaffPage } from "./staff-workspace.js";

export const MAX_INFUSIONS = 100;
export const INFUSION_FIELDS = [
  { key: "color", label: "Màu nước" },
  { key: "aroma", label: "Hương" },
  { key: "taste", label: "Vị và hậu vị" },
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
export function validTasting(sheet, draft = false) {
  if (!isTastingId(sheet?.id) || !textWithin(sheet.tea, 160) || (!draft && !sheet.tea.trim()) || !textWithin(sheet.notes, 3000)) return false;
  const rows = sheet.infusions;
  return Array.isArray(rows) && rows.length > 0 && rows.length <= MAX_INFUSIONS &&
    rows.every(row => isTastingId(row?.id) && typeof row.at === "string" && row.at.length <= 30 && Number.isFinite(Date.parse(row.at)) &&
      typeof row.seconds === "string" && /^\d{0,5}$/.test(row.seconds) && INFUSION_FIELDS.every(f => textWithin(row[f.key], 600))) &&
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
