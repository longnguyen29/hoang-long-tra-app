// Distributor programme (Hợp đồng hợp tác phân phối và hoa hồng, Dec 2026).
// Source of truth: the "Hợp đồng hợp tác phân phối và hoa hồng – Trà Hoàng Long" doc
// and "Đề xuất cơ chế thưởng đội phân phối". Two order types, cumulated separately:
//   Đơn sỉ (đơn tấn, nguyên liệu): no discount; 1tr per 100tr + 5tr per 10 tấn; profit share 0,5%
//   Đơn thương mại (thành phẩm):   discount ≤ 6%; 5tr per 200tr;                profit share 2%
// Bonuses are on paid revenue before discount, excl. VAT; part of a step carries over.
// Profit share is a contractual share of order profit, never equity (no shareholder rights).

export const DISTRIBUTOR_DEFAULTS = Object.freeze({
  wholesale_step_amount: 100000000,
  wholesale_step_bonus: 1000000,
  wholesale_volume_step_kg: 10000,
  wholesale_volume_bonus: 5000000,
  wholesale_profit_share_percent: 0.5,
  commercial_step_amount: 200000000,
  commercial_step_bonus: 5000000,
  commercial_max_discount_percent: 6,
  commercial_profit_share_percent: 2,
  settlement_payment_days: 15,
  contract_term_months: 12,
  renewal_notice_days: 30,
  breach_cure_days: 15,
  confidentiality_years: 2,
});

const num = v => (v === null || v === undefined || v === "" ? 0 : Number(v) || 0);
/** Whole steps crossed when a cumulative total moves from `before` to `after`. */
export const stepsCrossed = (before, after, step) => (step > 0 ? Math.max(0, Math.floor(num(after) / step) - Math.floor(num(before) / step)) : 0);
const round = v => Math.round(v);

/**
 * Bonus + profit share for one reconciliation period.
 * Inputs are VND / kg; `prior_*` = cumulative before this period, `period_*` = this period (paid orders only).
 */
export function settleDistributorPeriod(data = {}) {
  const p = { ...DISTRIBUTOR_DEFAULTS, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== null && v !== undefined && v !== "")) };
  const wRevSteps = stepsCrossed(p.wholesale_prior_revenue, num(p.wholesale_prior_revenue) + num(p.wholesale_period_revenue), num(p.wholesale_step_amount));
  const wKgSteps = stepsCrossed(p.wholesale_prior_kg, num(p.wholesale_prior_kg) + num(p.wholesale_period_kg), num(p.wholesale_volume_step_kg));
  const cRevSteps = stepsCrossed(p.commercial_prior_revenue, num(p.commercial_prior_revenue) + num(p.commercial_period_revenue), num(p.commercial_step_amount));
  const wholesale = {
    revenueBonus: wRevSteps * num(p.wholesale_step_bonus),
    volumeBonus: wKgSteps * num(p.wholesale_volume_bonus),
    profitShare: round(Math.max(0, num(p.wholesale_period_profit)) * num(p.wholesale_profit_share_percent) / 100),
    revenueSteps: wRevSteps, volumeSteps: wKgSteps,
  };
  const commercial = {
    revenueBonus: cRevSteps * num(p.commercial_step_bonus),
    profitShare: round(Math.max(0, num(p.commercial_period_profit)) * num(p.commercial_profit_share_percent) / 100),
    revenueSteps: cRevSteps,
  };
  const gross = wholesale.revenueBonus + wholesale.volumeBonus + wholesale.profitShare + commercial.revenueBonus + commercial.profitShare;
  const clawback = Math.max(0, num(p.clawback_amount));
  return {
    wholesale, commercial, gross, clawback,
    payable: Math.max(0, gross - clawback),
    carriedOver: clawback > gross ? clawback - gross : 0,
    nextPrior: {
      wholesale_revenue: num(p.wholesale_prior_revenue) + num(p.wholesale_period_revenue),
      wholesale_kg: num(p.wholesale_prior_kg) + num(p.wholesale_period_kg),
      commercial_revenue: num(p.commercial_prior_revenue) + num(p.commercial_period_revenue),
    },
  };
}

/** Partner's take on one order — the worked example used in the proposal doc. */
export function distributorOrderExample({ type = "commercial", gross = 0, discountPercent = 0, costs = 0, ...overrides } = {}) {
  const p = { ...DISTRIBUTOR_DEFAULTS, ...overrides };
  const commercial = type === "commercial";
  const discount = commercial ? round(num(gross) * Math.min(num(discountPercent), num(p.commercial_max_discount_percent)) / 100) : 0;
  const net = num(gross) - discount;
  const bonus = commercial
    ? Math.floor(num(gross) / num(p.commercial_step_amount)) * num(p.commercial_step_bonus)
    : Math.floor(num(gross) / num(p.wholesale_step_amount)) * num(p.wholesale_step_bonus);
  const profit = net - num(costs) - bonus;
  const share = round(Math.max(0, profit) * num(commercial ? p.commercial_profit_share_percent : p.wholesale_profit_share_percent) / 100);
  return { discount, net, bonus, profit, share, partnerTotal: bonus + share, companyKeeps: profit - share };
}
