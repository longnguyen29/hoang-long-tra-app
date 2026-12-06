import test from "node:test";
import assert from "node:assert/strict";
import { factorySections, movementBalance } from "./factory-archive.js";

test("maps every collection, sorts by date, tolerates missing keys", () => {
  const s = factorySections({
    "hl-stock-movements": { items: [{ id: 1, date: "2026-08-22", type: "Nhập", qty: 30 }, { id: 2, date: "2026-08-24", type: "Xuất", qty: 41 }], updated_at: "2026-08-24" },
    "hl-goals": { items: [{ id: "g" }], updated_at: "2026-08-25" },
    "hl-bad": { items: "nope" },
  });
  assert.deepEqual(s.km117.movements.map(m => m.id), [2, 1]);
  assert.equal(movementBalance(s.km117.movements), -11);
  assert.equal(s.goals.length, 1);
  assert.equal(s.machines.length, 0);
  assert.equal(s.lastUpdated, "2026-08-25");
});
