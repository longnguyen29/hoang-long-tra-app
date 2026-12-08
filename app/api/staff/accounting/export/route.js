import { authenticateManagerRequest } from "@/lib/staff-api-auth";
import { buildVouchers, periodRange, journalRows, periodSummary, trialBalance } from "@/lib/accounting-ledger";
import { buildAccountingWorkbook } from "@/lib/accounting-workbook";
import { PROFILE_LEGAL } from "@/lib/company-profile";
import { EVENT_CONTACT } from "@/lib/event-contact";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PAGE = 1000;
async function all(admin, table, columns, filter = q => q) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await filter(admin.from(table).select(columns)).range(from, from + PAGE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...(data || []));
    if (!data || data.length < PAGE) return rows;
  }
}

// Every source is read up to the end of the period so opening balances include
// everything booked before it. Nothing is written: the books are rebuilt each time.
async function loadSources(admin, to) {
  const end = `${to}T23:59:59+07:00`;
  const [orders, receivables, payments, expenses, orderCosts, leafPurchases, growers] = await Promise.all([
    all(admin, "orders", "id,ts,type,status,stage,customer_name,tax_number,estimated_total,sale_payable_total,payment_method,delivered_at", q => q.lte("ts", end)),
    all(admin, "receivables", "id,order_id,invoice_number,status"),
    all(admin, "receivable_payments", "id,receivable_id,amount,paid_at,method,reference", q => q.lte("paid_at", end)),
    all(admin, "expense_inbox", "id,description,amount,vendor,incurred_on,payment_status,status", q => q.lte("incurred_on", to)),
    all(admin, "order_costs", "id,order_id,category,description,quantity,unit_cost,payment_status,incurred_on,expense_id", q => q.lte("incurred_on", to)),
    all(admin, "leaf_purchases", "id,purchased_on,grower_id,grower_label,region,leaf_type,qty_kg,price_per_kg,amount,paid", q => q.lte("purchased_on", to)),
    all(admin, "leaf_growers", "id,name,region,commune,phone"),
  ]);
  return { orders, receivables, payments, expenses, orderCosts, leafPurchases, growers };
}

export async function GET(request) {
  const staff = await authenticateManagerRequest(request);
  if (!staff) return Response.json({ ok: false }, { status: 401 });

  const url = new URL(request.url);
  let period;
  try {
    period = periodRange({ kind: url.searchParams.get("kind") || "month", year: url.searchParams.get("year"), index: url.searchParams.get("index") || 1 });
  } catch {
    return Response.json({ ok: false, error: "invalid_period" }, { status: 400 });
  }
  const options = { expenseCashAccount: url.searchParams.get("cash") === "112" ? "112" : "111", leafCashAccount: url.searchParams.get("leafCash") === "112" ? "112" : "111" };

  let built;
  try {
    built = buildVouchers(await loadSources(staff.admin, period.to), options);
  } catch (error) {
    console.error("accounting export", error);
    return Response.json({ ok: false, error: "load_failed" }, { status: 502 });
  }
  const { vouchers, issues } = built;

  if (url.searchParams.get("format") === "json") {
    const journal = journalRows(vouchers, period.from, period.to);
    return Response.json({
      ok: true, period, issues,
      summary: periodSummary(vouchers, period.from, period.to),
      balances: trialBalance(vouchers, period.from, period.to),
      journal: journal.slice(0, 400), journalCount: journal.length,
    });
  }

  const unit = { name: PROFILE_LEGAL.name, taxNumber: PROFILE_LEGAL.taxNumber, address: EVENT_CONTACT.address };
  const buffer = await buildAccountingWorkbook({ vouchers, issues, period, unit, options });
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="so-ke-toan-hoang-long-${period.slug}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
