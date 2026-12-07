import test from "node:test";
import assert from "node:assert/strict";
import {
  buildVouchers, periodRange, vnDate, journalRows, trialBalance, generalLedger, cashBook,
  salesRegister, purchaseRegister, cashJournal, leafPurchaseList, periodSummary,
} from "./accounting-ledger.js";

const data = {
  orders: [
    { id: "W1", type: "wholesale", status: "completed", customer_name: "Quán A", tax_number: "0101", estimated_total: 10_000_000, sale_payable_total: 10_800_000, ts: "2026-11-03T03:00:00Z", delivered_at: "2026-11-05T18:00:00Z" },
    { id: "R1", type: "retail", status: "shipped", customer_name: "Chị B", estimated_total: 500_000, payment_method: "qr", ts: "2026-11-10T02:00:00Z" },
    { id: "P1", type: "wholesale", status: "pending", customer_name: "Pending", estimated_total: 9_000_000, ts: "2026-11-10T02:00:00Z" },
    { id: "C1", type: "wholesale", status: "confirmed", customer_name: "Chờ giao", estimated_total: 2_000_000, ts: "2026-11-11T02:00:00Z" },
    { id: "X1", type: "retail", status: "completed", stage: "cancelled", customer_name: "Huỷ", estimated_total: 300_000, ts: "2026-11-11T02:00:00Z" },
  ],
  receivables: [{ id: "rc1", order_id: "W1", invoice_number: "HD0001" }],
  payments: [{ id: "pay-1", receivable_id: "rc1", amount: 5_000_000, method: "bank_transfer", paid_at: "2026-11-20T03:00:00Z", reference: "UNC 12" }],
  expenses: [
    { id: "e1", description: "Thuê kho", vendor: "Ông C", amount: 6_000_000, incurred_on: "2026-11-02", payment_status: "paid", status: "classified" },
    { id: "e2", description: "Bao bì", vendor: "", amount: 1_200_000, incurred_on: "2026-11-04", payment_status: "committed", status: "unsorted" },
    { id: "e3", description: "Dự kiến", vendor: "X", amount: 9_000_000, incurred_on: "2026-11-04", payment_status: "planned", status: "unsorted" },
  ],
  orderCosts: [
    { id: "oc1", order_id: "W1", category: "packaging", description: "Bao bì", quantity: 1, unit_cost: 1_200_000, payment_status: "committed", incurred_on: "2026-11-04", expense_id: "e2" },
    { id: "oc2", order_id: "W1", category: "shipping", description: "Vận chuyển", quantity: 2, unit_cost: 150_000, payment_status: "paid", incurred_on: "2026-11-06", expense_id: null },
  ],
  leafPurchases: [{ id: "l1", purchased_on: "2026-10-30", grower_id: "g1", qty_kg: 100, price_per_kg: 30_000, amount: 3_000_000, paid: true, leaf_type: "Búp tươi" }],
  growers: [{ id: "g1", name: "Hộ Vàng A", commune: "Nậm Ty", region: "Hoàng Su Phì", phone: "09" }],
};

test("period ranges", () => {
  assert.deepEqual(periodRange({ kind: "month", year: 2026, index: 2 }).to, "2026-02-28");
  assert.equal(periodRange({ kind: "quarter", year: 2026, index: 4 }).from, "2026-10-01");
  assert.equal(periodRange({ kind: "year", year: 2026 }).to, "2026-12-31");
  assert.throws(() => periodRange({ kind: "month", year: 2026, index: 13 }));
});

test("Vietnam calendar date", () => {
  assert.equal(vnDate("2026-11-05T18:00:00Z"), "2026-11-06");
  assert.equal(vnDate("2026-11-02"), "2026-11-02");
});

test("vouchers follow the posting rules and balance", () => {
  const { vouchers, issues } = buildVouchers(data);
  const sale = vouchers.find(v => v.id === "sale:W1");
  assert.equal(sale.no, "HD0001");
  assert.equal(sale.date, "2026-11-06");
  assert.deepEqual(sale.lines.map(l => [l.account, l.debit, l.credit]), [["131", 10_800_000, 0], ["511", 0, 10_000_000], ["33311", 0, 800_000]]);
  assert.deepEqual(vouchers.find(v => v.id === "sale:R1").lines[0].account, "112");
  assert.ok(!vouchers.some(v => ["sale:P1", "sale:C1", "sale:X1"].includes(v.id)));
  assert.ok(!vouchers.some(v => v.id === "expense:e3"), "planned spending is not booked");
  assert.equal(vouchers.find(v => v.id === "expense:e2").lines[0].account, "632", "linked order cost uses its category");
  assert.equal(vouchers.find(v => v.id === "expense:e2").lines[1].account, "331");
  assert.ok(!vouchers.some(v => v.id === "cost:oc1"), "order cost already entered as an expense is not doubled");
  assert.equal(vouchers.find(v => v.id === "cost:oc2").lines[0].account, "6421");
  assert.ok(issues.some(i => i.kind === "pending_sale" && i.ref === "C1"));
  assert.ok(issues.some(i => i.kind === "cash_over_limit" && i.ref === "e1"));
  assert.ok(issues.some(i => i.kind === "missing_vendor" && i.ref === "e2"));
  assert.ok(issues.some(i => i.kind === "missing_invoice" && i.ref === "R1"));
});

test("registers and balances for November", () => {
  const { vouchers } = buildVouchers(data);
  const { from, to } = periodRange({ kind: "month", year: 2026, index: 11 });
  const journal = journalRows(vouchers, from, to);
  assert.equal(journal.reduce((s, r) => s + r.debit, 0), journal.reduce((s, r) => s + r.credit, 0));
  assert.ok(!journal.some(r => r.no.startsWith("PN")), "October leaf purchase stays out of November");

  const tb = trialBalance(vouchers, from, to);
  const cash = tb.find(r => r.account === "111");
  assert.equal(cash.opening, -3_000_000, "opening includes October cash paid for leaf");
  assert.equal(tb.find(r => r.account === "131").closingDebit, 5_800_000);
  assert.equal(tb.reduce((s, r) => s + r.closingDebit - r.closingCredit, 0), 0);

  const ledger = generalLedger(vouchers, from, to);
  const receivable = ledger.find(a => a.account === "131");
  assert.equal(receivable.entries.reduce((s, e) => s + e.debit, 0), 10_800_000);

  const bank = cashBook(vouchers, "112", from, to);
  assert.equal(bank.closing, 5_500_000);

  assert.equal(salesRegister(vouchers, from, to).length, 2);
  assert.equal(purchaseRegister(vouchers, from, to).length, 3);
  assert.equal(cashJournal(vouchers, from, to, "in").length, 2);
  assert.equal(cashJournal(vouchers, from, to, "out").length, 2);
  assert.equal(leafPurchaseList(vouchers, "2026-10-01", "2026-10-31")[0].seller, "Hộ Vàng A");

  const [nov] = periodSummary(vouchers, from, to);
  assert.equal(nov.revenue, 10_500_000);
  assert.equal(nov.vat, 800_000);
  assert.equal(nov.result, 10_500_000 - 1_200_000 - 300_000 - 6_000_000);
});
