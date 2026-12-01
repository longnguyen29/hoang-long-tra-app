export function outstandingAmount(row) {
  if (!["open", "partial"].includes(row.status)) return 0;
  return Math.max(0, Number(row.total) - Number(row.paid));
}

export function isOverdueReceivable(row, today) {
  return outstandingAmount(row) > 0 && Boolean(row.due_at) && row.due_at < today;
}

export function receivableWorklist(rows, filter, today) {
  if (filter === "all") return rows;
  const visible = rows.filter(row => filter === "overdue" ? isOverdueReceivable(row, today) : outstandingAmount(row) > 0);
  return visible.sort((a, b) => (a.due_at || "9999").localeCompare(b.due_at || "9999") || a.id.localeCompare(b.id));
}

export async function readReceivables(client, columns = "*") {
  const rows = [];
  for (let offset = 0; ; offset += 500) {
    const page = await client.from("receivables").select(columns)
      .order("issued_at", { ascending: false }).order("id").range(offset, offset + 499);
    if (page.error) return page;
    rows.push(...page.data);
    if (page.data.length < 500) return { data: rows, error: null };
  }
}
