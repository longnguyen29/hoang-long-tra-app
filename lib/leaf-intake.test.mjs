import test from "node:test";
import assert from "node:assert/strict";
import { leafTotals, monthKey, validateLeafPurchase } from "./leaf-intake.js";

test("totals use stored amount and count unpaid", () => {
  assert.deepEqual(leafTotals([{ qty_kg: "42", amount: "1890000", paid: true }, { qty_kg: 10, price_per_kg: 40000, paid: false }]), { kg: 52, amount: 2290000, unpaid: 400000 });
});

test("validation rejects missing grower, zero kg and bad date", () => {
  assert.match(validateLeafPurchase({ purchased_on: "2026-12-06", qty_kg: "5" }).error, /nông hộ/);
  assert.match(validateLeafPurchase({ purchased_on: "2026-12-06", grower_label: "A", qty_kg: "0" }).error, /kg/);
  assert.match(validateLeafPurchase({ purchased_on: "06/12", grower_label: "A", qty_kg: "1" }).error, /ngày/);
});

test("validation builds a clean row", () => {
  const { row } = validateLeafPurchase({ purchased_on: "2026-12-06", grower_id: "g1", qty_kg: "12.345", price_per_kg: "45000.4", paid: true, batch_id: "" }, [{ id: "g1" }]);
  assert.deepEqual(row, { purchased_on: "2026-12-06", grower_id: "g1", grower_label: "", region: "", grade: "", qty_kg: 12.35, price_per_kg: 45000, paid: true, batch_id: null, notes: "" });
  assert.equal(monthKey("2026-12-06"), "2026-12");
});
