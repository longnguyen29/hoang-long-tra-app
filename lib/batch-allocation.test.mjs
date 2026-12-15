import test from "node:test";
import assert from "node:assert/strict";
import { canReserveBatch, newBatchAllocation, remainingBatchKg } from "./batch-allocation.js";

test("allocation from a lot inherits its product and leaves the destination for staff to choose", () => {
  const lot = { id: "lot", product_id: "tea", status: "released", available_kg: 10, reserved_kg: 4 };
  assert.deepEqual(newBatchAllocation(lot), { batch_id: "lot", product_id: "tea", order_id: "", quantity_kg: "" });
  assert.equal(remainingBatchKg(lot), 6);
  assert.ok(canReserveBatch(lot));
  assert.equal(canReserveBatch({ ...lot, reserved_kg: 10 }), false);
  assert.equal(canReserveBatch({ ...lot, status: "draft" }), false);
});
