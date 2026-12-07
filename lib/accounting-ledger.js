// Automatic bookkeeping: turns live orders, collections and spending into
// double-entry vouchers, then into the registers of the SME accounting regime
// (Thông tư 133/2016/TT-BTC, still in force in 2026; its replacement is a draft).
//
// Nothing is stored: every export is rebuilt from the source tables, so a new
// order or expense appears in the next export automatically and a correction
// in the source corrects the books. The output is a working draft for the
// company's accountant — postings use documented default accounts and every
// assumption is listed on the "Kiểm tra" sheet.
//
// Pure functions only (no I/O) so the rules are unit-tested.

export const ACCOUNTS = {
  "111": "Tiền mặt",
  "112": "Tiền gửi ngân hàng",
  "131": "Phải thu của khách hàng",
  "152": "Nguyên liệu, vật liệu",
  "331": "Phải trả cho người bán",
  "33311": "Thuế GTGT đầu ra phải nộp",
  "511": "Doanh thu bán hàng và cung cấp dịch vụ",
  "632": "Giá vốn hàng bán",
  "6421": "Chi phí bán hàng",
  "6422": "Chi phí quản lý doanh nghiệp",
};

const CANCELLED = new Set(["cancelled", "canceled", "deleted", "void", "rejected"]);
const RECOGNISED_ORDER_STATUS = new Set(["shipped", "completed"]);
const ORDER_COST_ACCOUNT = { tea: "632", packaging: "632", production: "632", labor: "632", shipping: "6421", other: "6422" };
const BANK_METHODS = new Set(["qr", "bank", "bank_transfer", "transfer", "card", "vnpay", "momo"]);
export const CASH_LIMIT_NON_CASH = 5_000_000; // purchases from this amount must be paid non-cash to be deductible

const money = value => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number) : 0;
};

// Calendar date in Vietnam for a timestamp or date string.
export function vnDate(value) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}

export const formatVnDate = iso => iso ? iso.split("-").reverse().join("/") : "";

// kind: month (index 1–12) | quarter (1–4) | year
export function periodRange({ kind, year, index = 1 }) {
  const y = Number(year);
  if (!Number.isInteger(y) || y < 2000 || y > 2100) throw new Error("invalid_year");
  const pad = n => String(n).padStart(2, "0");
  const lastDay = (yy, m) => new Date(Date.UTC(yy, m, 0)).getUTCDate();
  if (kind === "year") return { from: `${y}-01-01`, to: `${y}-12-31`, label: `Năm ${y}`, slug: `${y}` };
  if (kind === "quarter") {
    const q = Number(index);
    if (![1, 2, 3, 4].includes(q)) throw new Error("invalid_quarter");
    const start = (q - 1) * 3 + 1, end = start + 2;
    return { from: `${y}-${pad(start)}-01`, to: `${y}-${pad(end)}-${lastDay(y, end)}`, label: `Quý ${q}/${y}`, slug: `${y}-Q${q}` };
  }
  if (kind === "month") {
    const m = Number(index);
    if (!(m >= 1 && m <= 12)) throw new Error("invalid_month");
    return { from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${lastDay(y, m)}`, label: `Tháng ${pad(m)}/${y}`, slug: `${y}-${pad(m)}` };
  }
  throw new Error("invalid_period");
}

const shortId = id => String(id || "").replace(/-/g, "").slice(0, 8).toUpperCase();
const line = (account, debit, credit = 0) => ({ account, debit: money(debit), credit: money(credit) });

function cashAccountForMethod(method) {
  if (method === "cash") return "111";
  return BANK_METHODS.has(String(method || "").toLowerCase()) ? "112" : null;
}

// Build balanced vouchers from source rows. Returns { vouchers, issues }.
export function buildVouchers(data, options = {}) {
  const expenseCash = options.expenseCashAccount === "112" ? "112" : "111";
  const leafCash = options.leafCashAccount === "112" ? "112" : "111";
  const vouchers = [];
  const issues = [];
  const issue = (kind, ref, message) => issues.push({ kind, ref, message });

  const receivableByOrder = new Map((data.receivables || []).map(r => [r.order_id, r]));
  const receivableById = new Map((data.receivables || []).map(r => [r.id, r]));
  const orderById = new Map((data.orders || []).map(o => [o.id, o]));
  const costByExpense = new Map((data.orderCosts || []).filter(c => c.expense_id).map(c => [c.expense_id, c]));
  const growerById = new Map((data.growers || []).map(g => [g.id, g]));

  // ── Sales ────────────────────────────────────────────────
  for (const order of data.orders || []) {
    const status = String(order.status || "").toLowerCase();
    if (CANCELLED.has(status) || CANCELLED.has(String(order.stage || "").toLowerCase())) continue;
    if (!RECOGNISED_ORDER_STATUS.has(status)) {
      if (status === "confirmed") issue("pending_sale", order.id, `Đơn ${order.id} (${order.customer_name}) đã xác nhận nhưng chưa giao — chưa ghi doanh thu.`);
      continue;
    }
    const net = money(order.estimated_total);
    if (net <= 0) { issue("no_amount", order.id, `Đơn ${order.id} đã giao nhưng chưa có giá trị — không thể ghi doanh thu.`); continue; }
    const gross = Math.max(net, money(order.sale_payable_total ?? net));
    const vat = gross - net;
    const receivable = receivableByOrder.get(order.id);
    let debitAccount = "131";
    let note = "";
    if (order.type === "retail" && !receivable) {
      debitAccount = cashAccountForMethod(order.payment_method) || "131";
      if (debitAccount !== "131") note = " (thu ngay khi bán lẻ)";
    }
    if (order.type === "wholesale" && !receivable) issue("no_receivable", order.id, `Đơn sỉ ${order.id} chưa có bản ghi công nợ — doanh thu ghi vào TK 131.`);
    if (vat > 0 && !String(order.tax_number || "").trim() && order.type === "wholesale") issue("missing_tax_number", order.id, `Đơn ${order.id} có thuế GTGT nhưng thiếu mã số thuế người mua.`);
    const date = vnDate(order.delivered_at || order.ts);
    const lines = [line(debitAccount, gross), line("511", 0, net)];
    if (vat > 0) lines.push(line("33311", 0, vat));
    vouchers.push({
      id: `sale:${order.id}`, kind: "sale", no: receivable?.invoice_number || `BH-${order.id}`, date, docDate: vnDate(order.ts),
      description: `Bán hàng cho ${order.customer_name || "khách lẻ"} — đơn ${order.id}${note}`,
      partner: order.customer_name || "", taxNumber: order.tax_number || "", invoice: receivable?.invoice_number || "",
      amounts: { net, vat, gross }, lines,
    });
    if (!receivable?.invoice_number) issue("missing_invoice", order.id, `Đơn ${order.id} chưa có số hóa đơn điện tử — đối chiếu với hóa đơn đã phát hành.`);
  }

  // ── Collections from customers ───────────────────────────
  for (const payment of data.payments || []) {
    const receivable = receivableById.get(payment.receivable_id);
    const order = receivable ? orderById.get(receivable.order_id) : null;
    const cash = payment.method === "cash" ? "111" : "112";
    const amount = money(payment.amount);
    if (amount <= 0) continue;
    vouchers.push({
      id: `receipt:${payment.id}`, kind: "receipt", no: `${cash === "111" ? "PT" : "BC"}-${shortId(payment.id)}`,
      date: vnDate(payment.paid_at), docDate: vnDate(payment.paid_at),
      description: `Thu tiền ${order?.customer_name || "khách hàng"}${receivable?.order_id ? ` — đơn ${receivable.order_id}` : ""}${payment.reference ? ` (${payment.reference})` : ""}`,
      partner: order?.customer_name || "", lines: [line(cash, amount), line("131", 0, amount)],
    });
  }

  // ── Spending entered in the expense inbox ────────────────
  for (const expense of data.expenses || []) {
    if (expense.status === "cancelled" || expense.payment_status === "planned") continue;
    const amount = money(expense.amount);
    if (amount <= 0) continue;
    const linkedCost = costByExpense.get(expense.id);
    const account = linkedCost ? ORDER_COST_ACCOUNT[linkedCost.category] || "6422" : "6422";
    const paid = expense.payment_status === "paid";
    const credit = paid ? expenseCash : "331";
    vouchers.push({
      id: `expense:${expense.id}`, kind: paid ? "payment" : "purchase", no: `${paid ? (credit === "111" ? "PC" : "BN") : "CP"}-${shortId(expense.id)}`,
      date: vnDate(expense.incurred_on), docDate: vnDate(expense.incurred_on),
      description: `${expense.description}${expense.vendor ? ` — ${expense.vendor}` : ""}${linkedCost ? ` (đơn ${linkedCost.order_id})` : ""}`,
      partner: expense.vendor || "", lines: [line(account, amount), line(credit, 0, amount)],
    });
    if (!expense.vendor) issue("missing_vendor", expense.id, `Khoản chi "${expense.description}" chưa ghi nhà cung cấp.`);
    if (paid && amount >= CASH_LIMIT_NON_CASH && credit === "111") issue("cash_over_limit", expense.id, `Khoản chi "${expense.description}" ${amount.toLocaleString("vi-VN")}đ ghi chi tiền mặt — từ 5 triệu đồng phải thanh toán không dùng tiền mặt để được tính chi phí được trừ.`);
  }

  // ── Order costs not already entered as an expense ────────
  for (const cost of data.orderCosts || []) {
    if (cost.expense_id || cost.payment_status === "planned") continue;
    const amount = money(Number(cost.quantity) * Number(cost.unit_cost));
    if (amount <= 0) continue;
    const paid = cost.payment_status === "paid";
    const credit = paid ? expenseCash : "331";
    vouchers.push({
      id: `cost:${cost.id}`, kind: paid ? "payment" : "purchase", no: `${paid ? (credit === "111" ? "PC" : "BN") : "CP"}-${shortId(cost.id)}`,
      date: vnDate(cost.incurred_on), docDate: vnDate(cost.incurred_on),
      description: `${cost.description} (chi phí đơn ${cost.order_id})`,
      partner: "", lines: [line(ORDER_COST_ACCOUNT[cost.category] || "6422", amount), line(credit, 0, amount)],
    });
  }

  // ── Fresh-leaf purchases from growers ────────────────────
  for (const purchase of data.leafPurchases || []) {
    const amount = money(purchase.amount ?? Number(purchase.qty_kg) * Number(purchase.price_per_kg));
    if (amount <= 0) { issue("leaf_no_price", purchase.id, `Phiếu thu mua búp ngày ${formatVnDate(vnDate(purchase.purchased_on))} chưa có đơn giá.`); continue; }
    const grower = growerById.get(purchase.grower_id);
    const seller = grower?.name || purchase.grower_label || "Nông hộ";
    const credit = purchase.paid ? leafCash : "331";
    vouchers.push({
      id: `leaf:${purchase.id}`, kind: "leaf", no: `PN-${shortId(purchase.id)}`,
      date: vnDate(purchase.purchased_on), docDate: vnDate(purchase.purchased_on),
      description: `Mua ${purchase.leaf_type || "búp tươi"} ${Number(purchase.qty_kg)} kg của ${seller}`,
      partner: seller, lines: [line("152", amount), line(credit, 0, amount)],
      leaf: { seller, address: [grower?.commune, grower?.region || purchase.region].filter(Boolean).join(", "), phone: grower?.phone || "", item: purchase.leaf_type || "Búp chè tươi", qty: Number(purchase.qty_kg), price: money(purchase.price_per_kg), amount, paid: Boolean(purchase.paid), payment: purchase.paid ? (credit === "111" ? "Tiền mặt" : "Chuyển khoản") : "Chưa thanh toán" },
    });
    if (purchase.paid && amount >= CASH_LIMIT_NON_CASH && credit === "111") issue("cash_over_limit", purchase.id, `Thu mua búp của ${seller} ${amount.toLocaleString("vi-VN")}đ trả tiền mặt — từ 5 triệu đồng phải chuyển khoản để được tính chi phí được trừ.`);
  }

  vouchers.sort((a, b) => a.date.localeCompare(b.date) || a.no.localeCompare(b.no));
  for (const voucher of vouchers) {
    const debit = voucher.lines.reduce((sum, l) => sum + l.debit, 0);
    const credit = voucher.lines.reduce((sum, l) => sum + l.credit, 0);
    if (debit !== credit) throw new Error(`unbalanced_voucher:${voucher.id}`);
  }
  return { vouchers, issues };
}

const inRange = (voucher, from, to) => voucher.date >= from && voucher.date <= to;

// General journal rows (S03a-DNN): one row per posting line, numbered.
export function journalRows(vouchers, from, to) {
  let row = 0;
  return vouchers.filter(v => inRange(v, from, to)).flatMap(v => v.lines.map(l => ({
    date: v.date, no: v.no, docDate: v.docDate, description: v.description, account: l.account,
    debit: l.debit, credit: l.credit, line: ++row,
  })));
}

// Per-account movements, with opening balance from everything before `from`.
export function trialBalance(vouchers, from, to) {
  const accounts = new Map();
  const get = account => {
    if (!accounts.has(account)) accounts.set(account, { account, name: ACCOUNTS[account] || "", opening: 0, debit: 0, credit: 0 });
    return accounts.get(account);
  };
  for (const voucher of vouchers) {
    if (voucher.date > to) continue;
    for (const l of voucher.lines) {
      const row = get(l.account);
      if (voucher.date < from) row.opening += l.debit - l.credit;
      else { row.debit += l.debit; row.credit += l.credit; }
    }
  }
  return [...accounts.values()].sort((a, b) => a.account.localeCompare(b.account)).map(row => {
    const closing = row.opening + row.debit - row.credit;
    return {
      ...row,
      openingDebit: Math.max(row.opening, 0), openingCredit: Math.max(-row.opening, 0),
      closingDebit: Math.max(closing, 0), closingCredit: Math.max(-closing, 0),
    };
  });
}

// General ledger (S03b-DNN): for each account, contra entries within the period.
export function generalLedger(vouchers, from, to) {
  const journal = journalRows(vouchers, from, to);
  const lineOf = new Map(journal.map(r => [`${r.no}|${r.account}|${r.debit}|${r.credit}`, r.line]));
  return trialBalance(vouchers, from, to).map(account => {
    const entries = [];
    for (const voucher of vouchers.filter(v => inRange(v, from, to))) {
      for (const l of voucher.lines.filter(x => x.account === account.account)) {
        const contra = voucher.lines.filter(x => x.account !== account.account && (l.debit ? x.credit : x.debit));
        for (const c of contra) {
          const share = l.debit ? Math.min(l.debit, c.credit) : Math.min(l.credit, c.debit);
          entries.push({ date: voucher.date, no: voucher.no, docDate: voucher.docDate, description: voucher.description,
            line: lineOf.get(`${voucher.no}|${l.account}|${l.debit}|${l.credit}`) || "", contra: c.account,
            debit: l.debit ? share : 0, credit: l.credit ? share : 0 });
        }
      }
    }
    return { ...account, entries };
  });
}

// Cash book (S04a-DNN) or bank book (S05-DNN) with running balance.
export function cashBook(vouchers, account, from, to) {
  const opening = trialBalance(vouchers, from, to).find(r => r.account === account)?.opening || 0;
  let balance = opening;
  const rows = [];
  for (const voucher of vouchers.filter(v => inRange(v, from, to))) {
    for (const l of voucher.lines.filter(x => x.account === account)) {
      balance += l.debit - l.credit;
      rows.push({ date: voucher.date, no: voucher.no, docDate: voucher.docDate, description: voucher.description,
        contra: voucher.lines.filter(x => x.account !== account).map(x => x.account).join(", "),
        in: l.debit, out: l.credit, balance });
    }
  }
  return { opening, rows, closing: balance };
}

export function salesRegister(vouchers, from, to) {
  return vouchers.filter(v => v.kind === "sale" && inRange(v, from, to)).map(v => ({
    date: v.date, no: v.no, docDate: v.docDate, description: v.description, partner: v.partner, taxNumber: v.taxNumber,
    debitAccount: v.lines[0].account, gross: v.amounts.gross, net: v.amounts.net, vat: v.amounts.vat,
  }));
}

export function purchaseRegister(vouchers, from, to) {
  return vouchers.filter(v => ["purchase", "payment", "leaf"].includes(v.kind) && inRange(v, from, to)).map(v => {
    const debit = v.lines.find(l => l.debit);
    const credit = v.lines.find(l => l.credit);
    return { date: v.date, no: v.no, docDate: v.docDate, description: v.description, partner: v.partner,
      account: debit.account, amount: debit.debit, creditAccount: credit.account };
  });
}

export function cashJournal(vouchers, from, to, direction) {
  const isCash = account => account === "111" || account === "112";
  return vouchers.filter(v => inRange(v, from, to)).flatMap(v => {
    const cashLine = v.lines.find(l => isCash(l.account) && (direction === "in" ? l.debit : l.credit));
    if (!cashLine) return [];
    const other = v.lines.filter(l => l !== cashLine);
    return [{ date: v.date, no: v.no, docDate: v.docDate, description: v.description, cashAccount: cashLine.account,
      amount: direction === "in" ? cashLine.debit : cashLine.credit,
      split: Object.fromEntries(other.map(l => [l.account, direction === "in" ? l.credit : l.debit])) }];
  });
}

export function leafPurchaseList(vouchers, from, to) {
  return vouchers.filter(v => v.kind === "leaf" && inRange(v, from, to)).map(v => ({ date: v.date, no: v.no, ...v.leaf }));
}

// Month-by-month summary for the management sheet.
export function periodSummary(vouchers, from, to) {
  const months = new Map();
  for (const voucher of vouchers.filter(v => inRange(v, from, to))) {
    const key = voucher.date.slice(0, 7);
    if (!months.has(key)) months.set(key, { month: key, revenue: 0, vat: 0, collected: 0, cogs: 0, selling: 0, admin: 0, leaf: 0, otherPurchases: 0 });
    const m = months.get(key);
    for (const l of voucher.lines) {
      if (l.account === "511") m.revenue += l.credit - l.debit;
      if (l.account === "33311") m.vat += l.credit - l.debit;
      if ((l.account === "111" || l.account === "112") && l.debit) m.collected += l.debit;
      if (l.account === "632") m.cogs += l.debit - l.credit;
      if (l.account === "6421") m.selling += l.debit - l.credit;
      if (l.account === "6422") m.admin += l.debit - l.credit;
      if (l.account === "152") (voucher.kind === "leaf" ? (m.leaf += l.debit) : (m.otherPurchases += l.debit));
    }
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month)).map(m => ({ ...m, result: m.revenue - m.cogs - m.selling - m.admin }));
}
