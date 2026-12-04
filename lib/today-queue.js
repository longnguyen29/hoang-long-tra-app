import { houseDateKey } from "./dashboard-calendar.js";
import { buildJourneyQueue, customerOrderHref, journeyWorkHref } from "./customer-journey.js";
import { outstandingAmount } from "./receivable-worklist.js";
import { ORDER_WAITING_ON, orderStageMeta, reconcileOrderStage } from "./order-flow.js";

export const TODAY_AREAS = [
  { id: "money", label: "Tiền" },
  { id: "orders", label: "Đơn hàng" },
  { id: "customers", label: "Khách hàng" },
  { id: "tasks", label: "Việc được giao" },
];

export const TODAY_BUCKETS = [
  { id: "late", label: "Quá hạn hoặc bị vướng" },
  { id: "today", label: "Hôm nay" },
  { id: "soon", label: "7 ngày tới" },
  { id: "open", label: "Đang mở, chưa đặt hạn" },
];

const DAY = 86400000;
const money = value => `${new Intl.NumberFormat("vi-VN").format(Math.round(Number(value) || 0))} ₫`;

// Dates compare as Vietnam calendar days. A date-only column is already one.
const dayKey = value => {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return Number.isNaN(new Date(value).getTime()) ? null : houseDateKey(new Date(value));
};
const dayGap = (key, today) => Math.round((Date.parse(key) - Date.parse(today)) / DAY);

function bucketFor(due, today) {
  if (!due) return "open";
  const gap = dayGap(due, today);
  if (gap < 0) return "late";
  if (gap === 0) return "today";
  return gap <= 7 ? "soon" : null;
}

export function dueText(item, today) {
  if (item.blocked) return "Bị vướng";
  if (!item.due) return item.since ? `Mở ${Math.max(0, -dayGap(item.since, today))} ngày` : "Chưa đặt hạn";
  const gap = dayGap(item.due, today);
  if (gap < 0) return `Trễ ${-gap} ngày`;
  if (gap === 0) return "Hôm nay";
  return gap === 1 ? "Ngày mai" : `Còn ${gap} ngày`;
}

export function isOpenOrder(order) {
  if (order.deleted_at || ["cancelled", "canceled", "deleted"].includes(order.status)) return false;
  return reconcileOrderStage(order.stage, order.status) !== "completed";
}

export function buildTodayQueue(input = {}, now = new Date()) {
  const { orders = [], receivables = [], followups = [], tasks = [], staff = [] } = input;
  const today = houseDateKey(now);
  const items = [];
  const add = item => {
    const bucket = item.blocked ? "late" : bucketFor(item.due, today);
    if (bucket) items.push({ since: null, blocked: false, amount: null, detail: "", ...item, bucket });
  };
  const orderById = new Map(orders.map(order => [order.id, order]));

  for (const order of orders.filter(isOpenOrder)) {
    const stage = orderStageMeta(reconcileOrderStage(order.stage, order.status));
    const blocked = order.health === "blocked";
    const waiting = ORDER_WAITING_ON.find(item => item.id === order.waiting_on)?.label;
    add({
      id: `order:${order.id}`, area: "orders", blocked,
      title: `${order.customer_name || order.id} · ${stage.shortLabel}`,
      detail: (blocked && order.health_note?.trim()) || stage.nextAction,
      owner: waiting ? `Chờ: ${waiting}` : "Chưa rõ",
      due: null, since: dayKey(order.ts),
      href: customerOrderHref(order.id), action: blocked ? "Gỡ vướng" : "Mở đơn",
    });
  }

  for (const row of receivables) {
    const amount = outstandingAmount(row);
    if (!(amount > 0)) continue;
    const name = orderById.get(row.order_id)?.customer_name || row.order_id || row.id;
    add({
      id: `receivable:${row.id}`, area: "money", amount,
      title: `${name} · còn phải thu ${money(amount)}`,
      owner: "Chưa rõ", due: dayKey(row.due_at), since: dayKey(row.issued_at || row.created_at),
      href: row.order_id ? customerOrderHref(row.order_id) : "/admin/operations?tab=finance",
      action: "Xem công nợ",
    });
  }

  const followedSamples = new Set();
  for (const row of followups) {
    if (!["pending", "sending", "failed"].includes(row.status)) continue;
    if (row.sample_request_id) followedSamples.add(row.sample_request_id);
    add({
      id: `followup:${row.id}`, area: "customers", blocked: row.status === "failed",
      title: `${row.customer_name || row.phone || "Khách nhận mẫu"} · hỏi thăm mẫu`,
      detail: row.status === "failed" ? "Tin nhắn chưa gửi được, cần kiểm tra." : row.phone || "",
      owner: "Chưa rõ", due: dayKey(row.due_at),
      href: "/admin/orders#sample-followups", action: "Hỏi thăm",
    });
  }

  // Order and payment steps already come from their own records above.
  const journey = buildJourneyQueue({ ...input, now }).filter(action =>
    !["order-risk", "payment"].includes(action.kind)
    && !(action.kind === "feedback" && followedSamples.has(action.sourceId)));
  for (const action of journey) {
    add({
      id: `journey:${action.opportunity.id}:${action.key}`, area: "customers",
      title: `${action.opportunity.business_name || "Khách hàng"} · ${action.title}`,
      detail: action.detail || "", owner: action.opportunity.owner?.trim() || "Chưa rõ", due: dayKey(action.dueAt),
      href: journeyWorkHref(action), action: "Mở hồ sơ",
    });
  }

  const staffName = new Map(staff.map(person => [person.user_id, person.display_name]));
  for (const task of tasks) {
    if (["completed", "cancelled"].includes(task.status)) continue;
    const blocked = task.status === "blocked";
    add({
      id: `task:${task.id}`, area: "tasks", blocked,
      title: task.title, detail: (blocked && task.blocked_note) || task.reference_text || "",
      owner: staffName.get(task.assigned_to) || "Chưa rõ", due: dayKey(task.due_at),
      href: "/admin/work", action: "Mở việc",
    });
  }

  const rank = Object.fromEntries(TODAY_BUCKETS.map((bucket, index) => [bucket.id, index]));
  return items.sort((a, b) => rank[a.bucket] - rank[b.bucket]
    || Number(b.blocked) - Number(a.blocked)
    || (a.due || a.since || "9999").localeCompare(b.due || b.since || "9999")
    || (b.amount || 0) - (a.amount || 0)
    || a.id.localeCompare(b.id));
}

// Spreadsheet programs run cells that start with these characters as formulas.
const csvCell = value => {
  const text = String(value ?? "");
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
};

export function todayCsv(items, today) {
  const area = Object.fromEntries(TODAY_AREAS.map(item => [item.id, item.label]));
  const rows = [["Hạn", "Mảng", "Việc", "Chi tiết", "Phụ trách / đang chờ", "Số tiền còn phải thu"],
    ...items.map(item => [dueText(item, today), area[item.area], item.title, item.detail, item.owner, item.amount ?? ""])];
  return `﻿${rows.map(row => row.map(csvCell).join(",")).join("\r\n")}`;
}

// PostgREST caps one response, so read every page instead of silently losing rows.
export async function readAll(makeQuery, size = 500) {
  const rows = [];
  for (let from = 0; ; from += size) {
    const page = await makeQuery().range(from, from + size - 1);
    if (page.error) return { data: rows, error: page.error };
    rows.push(...(page.data || []));
    if ((page.data || []).length < size) return { data: rows, error: null };
  }
}
