// Pure helpers for the leaf intake ledger (Thu mua búp). Tested in lib/leaf-intake.test.mjs.

// Regions used across the factory app (vùng field) — kept in one place.
export const LEAF_REGIONS = ["Hoàng Su Phì", "Xín Mần", "Vị Xuyên", "Bắc Quang", "Quang Bình", "Bắc Mê", "Yên Minh", "Đồng Văn", "Khác"];

export const monthKey = date => String(date || "").slice(0, 7);

export function leafTotals(rows) {
  return rows.reduce((sum, row) => {
    const amount = Number(row.amount ?? Math.round((Number(row.qty_kg) || 0) * (Number(row.price_per_kg) || 0))) || 0;
    sum.kg += Number(row.qty_kg) || 0;
    sum.amount += amount;
    if (!row.paid) sum.unpaid += amount;
    return sum;
  }, { kg: 0, amount: 0, unpaid: 0 });
}

/** Turn the form into a database row, or return a Vietnamese error. */
export function validateLeafPurchase(form, growers = []) {
  const qty = Number(form.qty_kg), price = Number(form.price_per_kg || 0);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.purchased_on || "")) return { error: "Chọn ngày thu mua." };
  if (!form.grower_id && !String(form.grower_label || "").trim()) return { error: "Chọn nông hộ." };
  if (form.grower_id && !growers.some(g => g.id === form.grower_id)) return { error: "Nông hộ không còn trong danh sách." };
  if (!(qty > 0) || qty > 100000) return { error: "Số kg phải lớn hơn 0." };
  if (!(price >= 0)) return { error: "Giá không hợp lệ." };
  return {
    row: {
      purchased_on: form.purchased_on,
      grower_id: form.grower_id || null,
      grower_label: form.grower_id ? "" : String(form.grower_label || "").trim().slice(0, 160),
      region: form.region || "",
      grade: String(form.grade || "").trim().slice(0, 80),
      qty_kg: Math.round(qty * 100) / 100,
      price_per_kg: Math.round(price),
      paid: Boolean(form.paid),
      batch_id: form.batch_id || null,
      notes: String(form.notes || "").trim().slice(0, 2000),
    },
  };
}
