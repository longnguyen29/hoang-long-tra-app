import test from "node:test";
import assert from "node:assert/strict";
import { buildTodayQueue, dueText, readAll, todayCsv } from "./today-queue.js";

const now = new Date("2026-12-04T10:00:00+07:00");

test("merges sources, orders by urgency and drops closed work", () => {
  const queue = buildTodayQueue({
    orders: [
      { id: "A", customer_name: "Quán A", status: "pending", stage: "new_order", ts: "2026-12-01T09:00:00+07:00" },
      { id: "B", customer_name: "Quán B", status: "confirmed", health: "blocked", health_note: "Thiếu địa chỉ" },
      { id: "C", status: "completed" },
      { id: "D", status: "cancelled" },
    ],
    receivables: [
      { id: "r1", order_id: "A", total: 100, paid: 40, status: "partial", due_at: "2026-12-01" },
      { id: "r2", order_id: "C", total: 100, paid: 100, status: "paid", due_at: "2026-11-01" },
      { id: "r3", order_id: "C", total: 100, paid: 0, status: "open", due_at: "2027-03-01" },
    ],
    tasks: [
      { id: "t1", title: "Kiểm lô", status: "assigned", assigned_to: "u1", due_at: "2026-12-04T16:00:00+07:00" },
      { id: "t2", title: "Xong", status: "completed", due_at: "2026-12-01T00:00:00Z" },
    ],
    staff: [{ user_id: "u1", display_name: "Nhân viên thử" }],
  }, now);
  assert.deepEqual(queue.map(item => item.id), ["order:B", "receivable:r1", "task:t1", "order:A"]);
  assert.equal(queue[1].amount, 60);
  assert.equal(dueText(queue[1], "2026-12-04"), "Trễ 3 ngày");
  assert.equal(queue[2].owner, "Nhân viên thử");
  assert.equal(dueText(queue[3], "2026-12-04"), "Mở 3 ngày");
});

test("customer steps carry the record owner", () => {
  const [item] = buildTodayQueue({ opportunities: [{ id: "o", business_name: "Quán thử", owner: "Người phụ trách", stage: "new", next_action: "Gọi lại", next_action_at: "2026-12-01T09:00:00+07:00" }] }, now);
  assert.equal(item.owner, "Người phụ trách");
  assert.equal(item.bucket, "late");
});

test("uses the Vietnam calendar day", () => {
  const [item] = buildTodayQueue({ tasks: [{ id: "t", title: "x", status: "assigned", due_at: "2026-12-03T18:00:00Z" }] }, now);
  assert.equal(item.bucket, "today");
});

test("readAll follows every page and reports failures", async () => {
  const all = Array.from({ length: 5 }, (_, i) => i);
  const ok = await readAll(() => ({ range: async (a, b) => ({ data: all.slice(a, b + 1) }) }), 2);
  assert.deepEqual(ok.data, all);
  const bad = await readAll(() => ({ range: async () => ({ error: { message: "no" } }) }), 2);
  assert.equal(bad.error.message, "no");
});

test("CSV neutralises formulas", () => {
  const csv = todayCsv([{ area: "orders", title: "=HYPERLINK(1)", detail: 'a "b"', owner: "x", due: null }], "2026-12-04");
  assert.match(csv, /"'=HYPERLINK\(1\)"/);
  assert.match(csv, /"a ""b"""/);
});
