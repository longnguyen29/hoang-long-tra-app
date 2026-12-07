import test from "node:test";
import assert from "node:assert/strict";
import { distributorOrderExample, settleDistributorPeriod, stepsCrossed } from "./distributor-program.js";

test("reproduces the 1 tỷ commercial order in the proposal doc", () => {
  const r = distributorOrderExample({ type: "commercial", gross: 1_000_000_000, discountPercent: 6, costs: 420_000_000 });
  assert.deepEqual(r, { discount: 60_000_000, net: 940_000_000, bonus: 25_000_000, profit: 495_000_000, share: 9_900_000, partnerTotal: 34_900_000, companyKeeps: 485_100_000 });
});

test("discount is capped at 6% and wholesale gets none", () => {
  assert.equal(distributorOrderExample({ gross: 100_000_000, discountPercent: 10 }).discount, 6_000_000);
  assert.equal(distributorOrderExample({ type: "wholesale", gross: 100_000_000, discountPercent: 5 }).discount, 0);
});

test("steps carry over between periods", () => {
  assert.equal(stepsCrossed(150_000_000, 250_000_000, 100_000_000), 1);
  assert.equal(stepsCrossed(0, 99_999_999, 100_000_000), 0);
});

test("period settlement: tiers, tonnage, profit share, clawback", () => {
  const r = settleDistributorPeriod({
    wholesale_prior_revenue: 950_000_000, wholesale_period_revenue: 300_000_000,
    wholesale_prior_kg: 9_000, wholesale_period_kg: 2_500, wholesale_period_profit: 40_000_000,
    commercial_prior_revenue: 150_000_000, commercial_period_revenue: 500_000_000, commercial_period_profit: 200_000_000,
    clawback_amount: 1_000_000,
  });
  assert.equal(r.wholesale.revenueBonus, 3_000_000);   // 9,5 → 12,5 hundred-millions: 3 steps
  assert.equal(r.wholesale.volumeBonus, 5_000_000);    // 9 → 11,5 tấn: crosses 10 tấn once
  assert.equal(r.wholesale.profitShare, 200_000);      // 0,5% × 40tr
  assert.equal(r.commercial.revenueBonus, 15_000_000); // 150 → 650 triệu: 200, 400, 600 → 3 steps × 5tr
  assert.equal(r.commercial.profitShare, 4_000_000);   // 2% × 200tr
  assert.equal(r.gross, 27_200_000);
  assert.equal(r.payable, 26_200_000);
  assert.deepEqual(r.nextPrior, { wholesale_revenue: 1_250_000_000, wholesale_kg: 11_500, commercial_revenue: 650_000_000 });
});
