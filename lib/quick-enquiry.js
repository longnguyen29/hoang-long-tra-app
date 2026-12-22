import { GIFT_BOXES, GIFT_TIERS, GIFT_NOTE_LIMIT, giftBags, giftMoney, validGiftQuantity } from "./gift-boxes.js";

// Three-step "one question at a time" enquiry shown on every public page.
// Short forms convert better on phones: what you need → how big → Zalo number.
// Leads reuse the existing event-enquiry CRM transaction (throttling, duplicate
// handling, Telegram alert); this module only shapes the answers into its note.

export const QUICK_ENQUIRY_NEEDS = Object.freeze([
  {
    id: "wholesale", intent: "quote",
    vi: "Trà cho quán / cửa hàng", en: "Tea for my café or shop",
    hint: { vi: "Nhập sỉ, báo giá theo kg", en: "Wholesale, price per kg" },
    question: { vi: "Quán dùng khoảng bao nhiêu trà mỗi tháng?", en: "How much tea does your shop use a month?" },
    scales: [
      { id: "lt10", vi: "Dưới 10 kg", en: "Under 10 kg" },
      { id: "10-50", vi: "10–50 kg", en: "10–50 kg" },
      { id: "gt50", vi: "Trên 50 kg", en: "Over 50 kg" },
      { id: "unsure", vi: "Chưa rõ, cần tư vấn", en: "Not sure yet" },
    ],
  },
  {
    id: "gift", intent: "quote",
    vi: "Quà tặng cơ quan, doanh nghiệp", en: "Gifts for a company or agency",
    hint: { vi: "Hộp quà trà Shan Tuyết", en: "Shan Tuyết tea gift boxes" },
    question: { vi: "Anh/chị cần khoảng bao nhiêu hộp?", en: "About how many boxes?" },
    scales: [
      { id: "lt20", vi: "Dưới 20 hộp", en: "Under 20 boxes" },
      { id: "20-100", vi: "20–100 hộp", en: "20–100 boxes" },
      { id: "gt100", vi: "Trên 100 hộp", en: "Over 100 boxes" },
      { id: "unsure", vi: "Chưa rõ, cần tư vấn", en: "Not sure yet" },
    ],
  },
  {
    id: "retail", intent: "sample",
    vi: "Mua trà dùng hoặc biếu", en: "Tea for myself or a gift",
    hint: { vi: "Mua lẻ, giao toàn quốc", en: "Retail, delivered nationwide" },
    question: { vi: "Anh/chị mua cho ai?", en: "Who is it for?" },
    scales: [
      { id: "self", vi: "Cho gia đình dùng", en: "For my family" },
      { id: "few-gifts", vi: "Biếu vài người", en: "A few gifts" },
      { id: "unsure", vi: "Chưa rõ, cần tư vấn", en: "Not sure yet" },
    ],
  },
  {
    id: "cooperation", intent: "cooperation",
    vi: "Hợp tác, phân phối, xuất khẩu", en: "Partnership, distribution, export",
    hint: { vi: "Đại lý, chuỗi, xúc tiến thương mại", en: "Agents, chains, trade promotion" },
    question: { vi: "Hình thức hợp tác nào?", en: "What kind of partnership?" },
    scales: [
      { id: "agent", vi: "Đại lý tỉnh / thành", en: "Regional agent" },
      { id: "chain", vi: "Chuỗi, hệ thống cửa hàng", en: "Chain or retail network" },
      { id: "export", vi: "Xuất khẩu", en: "Export" },
      { id: "agency", vi: "Cơ quan, xúc tiến thương mại", en: "Agency or trade promotion" },
    ],
  },
]);

export const QUICK_ENQUIRY_ZALO = "0903333841";
const HIDDEN = /[\u0000-\u001f\u007f-\u009f؜​-‏‪-‮⁠-⁯﻿]/gu;
const PATH = /^\/[a-z0-9\-/_[\]]{0,80}$/i;
function bad(code = "invalid_request") { throw new Error(code); }
function clean(value, max, required = false) {
  if (typeof value !== "string" || value.length > max) bad();
  const result = value.normalize("NFC").replace(HIDDEN, "").replace(/\s+/gu, " ").trim();
  if (required && !result) bad();
  return result;
}

export function quickEnquiryNeed(id) {
  return QUICK_ENQUIRY_NEEDS.find((need) => need.id === id) || null;
}

// Turns the widget's answers into the event-enquiry payload. Throws the same
// error codes the event-enquiry route already maps to user-facing messages.
export function quickEnquiryInput(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) bad();
  if (raw.consent !== true) bad("consent_required");
  if (typeof raw.website !== "string" || raw.website.trim()) bad();
  const need = quickEnquiryNeed(raw.need);
  if (!need) bad();
  const gift = GIFT_BOXES.find(box => box.id === raw.giftBox);
  if (raw.giftBox !== undefined && (!gift || need.id !== "gift")) bad();
  if (raw.giftSet !== undefined || raw.giftTea !== undefined) bad();
  const configured = raw.giftTier !== undefined || raw.giftQuantity !== undefined || raw.giftNote !== undefined;
  const tier = GIFT_TIERS.find(item => item.id === raw.giftTier);
  const scale = need.scales.find(item => item.id === raw.scale);
  if (configured) {
    if (!gift || !tier || !validGiftQuantity(raw.giftQuantity) || raw.scale !== undefined) bad();
    if (raw.giftNote !== undefined && typeof raw.giftNote !== "string") bad();
  } else if (!scale) bad();
  const giftNote = raw.giftNote === undefined ? "" : clean(raw.giftNote.replace(/[\r\n\t]/g, " "), GIFT_NOTE_LIMIT);
  let phone;
  try { phone = clean(raw.phone, 40, true); } catch { bad("invalid_contact"); }
  const digits = phone.replace(/\D/g, "");
  if (!/^\+?[0-9 ().-]+$/.test(phone) || digits.length < 8 || digits.length > 15 || /^\+0/.test(phone)) bad("invalid_contact");
  const name = clean(raw.name, 80, true);
  const page = typeof raw.page === "string" && PATH.test(raw.page) ? raw.page : "";
  const subject = gift ? `Hộp quà ${gift.name.vi} (${gift.detail.vi})` : need.vi;
  const edition = configured && gift[tier.id];
  const note = ["[hoi-nhanh]", `Nhu cầu: ${subject}`,
    configured ? `Số lượng: ${raw.giftQuantity} hộp` : `Quy mô: ${scale.vi}`,
    configured && `Phiên bản: ${tier.vi} · ${giftMoney(edition.price)}/hộp`,
    configured && `Trà: ${edition.tea.vi} · ${gift.pack.vi}`,
    configured && giftBags(raw.giftQuantity, "vi"),
    configured && `Tổng dự kiến (hộp, trà và túi xách): ${giftMoney(edition.price * raw.giftQuantity)}`,
    "Liên hệ qua Zalo", page && `Trang: ${page}`, giftNote && `Ghi chú của khách: ${giftNote}`]
    .filter(Boolean).join(" | ");
  return {
    requestId: raw.requestId, name, business: "", contact: phone, intent: need.intent, note,
    consent: true, website: "", attribution: { source: "website", medium: "owned", campaign: "event_contact_v1" },
  };
}

// Pages that already carry their own bottom bar, a full form, or staff work.
const HIDDEN_PREFIXES = ["/admin", "/ops", "/shop", "/mua-rieng", "/meet", "/sign-documents", "/ui-review",
  "/sample", "/dat-tra-rieng", "/mau-thu-doanh-nghiep", "/hong-tra-ban-si", "/partners", "/doi-tac", "/don-hang"];
export function quickEnquiryVisible(pathname = "") {
  return !HIDDEN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
