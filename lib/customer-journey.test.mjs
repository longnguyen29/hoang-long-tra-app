import test from "node:test";
import assert from "node:assert/strict";
import { buildCustomerJourney, buildJourneyQueue, relativeDueLabel } from "./customer-journey.js";

const now = new Date("2026-08-31T12:00:00+07:00");
test('DNC removes sample and quote outreach actions while retaining accepted-order work',()=>{
 const result=buildCustomerJourney({opportunity:{id:'dnc',contact:'0903333841',prospect_suppressed:true,stage:'lead'},
 samples:[{id:'s',opportunity_id:'dnc',status:'new',ts:'2026-08-01'}],
 quotes:[{id:'q1',opportunity_id:'dnc',status:'draft',created_at:'2026-08-01'},{id:'q2',opportunity_id:'dnc',status:'accepted',accepted_at:'2026-08-02'}]});
 assert.deepEqual(result.actions.map(a=>a.kind),['order']);
 assert.equal(result.counts.samples,1);
});
test('explicit sample ownership overrides shared phone and legacy source hints',()=>{
 const result=buildCustomerJourney({opportunity:{id:'one',contact:'0903333841',source_id:'foreign'},samples:[
 {id:'foreign',opportunity_id:'two',phone:'0903333841',ts:'2026-08-01',status:'new'},
 {id:'owned',opportunity_id:'one',phone:'0903333899',ts:'2026-08-02',status:'new'},
 {id:'legacy',phone:'0903333841',ts:'2026-08-03',status:'new'}]});
 assert.equal(result.counts.samples,2);
 assert.equal(result.timeline.some(item=>item.id==='sample:foreign'),false);
});
const opportunity = {
  id: "opp-1", business_name: "Quán Một", contact: "+84 903 333 841", stage: "feedback",
  source_type: "sample", source_id: "sample-1", next_action: "Hỏi phản hồi", next_action_at: "2026-08-30T09:00:00+07:00",
  created_at: "2026-08-20T09:00:00+07:00", updated_at: "2026-08-30T09:00:00+07:00",
};

test("joins the complete customer journey by opportunity, contact, quote and partner", () => {
  const result = buildCustomerJourney({
    opportunity,
    now,
    samples: [{ id: "sample-1", phone: "0903333841", store_name: "Quán Một", pack: "4 trà", status: "sent", ts: "2026-08-25T09:00:00+07:00" }],
    recipes: [{ id: "recipe-1", opportunity_id: "opp-1", name: "Trà đào", purpose: "Menu hè", status: "approved", created_at: "2026-08-26T09:00:00+07:00", updated_at: "2026-08-27T09:00:00+07:00" }],
    recipeVersions: [{ id: "version-1", recipe_id: "recipe-1", version_number: 2, result: "pass", created_at: "2026-08-27T08:00:00+07:00" }],
    quotes: [{ id: "quote-1", opportunity_id: "opp-1", contact: "0903333841", status: "accepted", total: 1200000, accepted_at: "2026-08-28T09:00:00+07:00", created_at: "2026-08-27T09:00:00+07:00" }],
    partners: [{ id: "partner-1", opportunity_id: "opp-1", contact: "0903333841", reorder_cadence_days: 30 }],
    orders: [{ id: "order-1", quote_id: "quote-1", partner_account_id: "partner-1", contact: "0903333841", status: "completed", estimated_total: 1200000, ts: "2026-08-28T10:00:00+07:00", delivered_at: "2026-08-28T12:00:00+07:00" }],
    receivables: [{ id: "rec-1", order_id: "order-1", total: 1200000, paid: 200000, status: "partial", created_at: "2026-08-28T10:00:00+07:00", updated_at: "2026-08-28T10:00:00+07:00" }],
  });

  assert.deepEqual(result.counts, { samples: 1, recipes: 1, quotes: 1, orders: 1 });
  assert.ok(result.timeline.some((item) => item.id === "recipe-version:version-1"));
  assert.ok(result.timeline.some((item) => item.id === "delivery:order-1"));
  assert.ok(result.actions.some((item) => item.kind === "payment" && item.detail.includes("1.000.000")));
});

test("turns an approved recipe without a quote into the next commercial action", () => {
  const result = buildCustomerJourney({
    opportunity: { ...opportunity, next_action: "", next_action_at: null }, now,
    recipes: [{ id: "recipe-2", opportunity_id: "opp-1", name: "Shan mật sữa", status: "approved", updated_at: "2026-08-30T09:00:00+07:00" }],
  });
  assert.equal(result.actions[0].command, "create-quote");
  assert.match(result.actions[0].title, /Tạo báo giá/);
});

test("queue keeps only the most urgent action for each relationship", () => {
  const queue = buildJourneyQueue({
    opportunities: [opportunity, { ...opportunity, id: "opp-2", business_name: "Quán Hai", contact: "0911222333", next_action: "Gọi lại", next_action_at: "2026-08-31T09:00:00+07:00" }],
    now,
  });
  assert.equal(queue.length, 2);
  assert.equal(queue[0].opportunity.id, "opp-1");
});

test("formats due dates for a low-tech action label", () => {
  assert.equal(relativeDueLabel("2026-08-31T09:00:00+07:00", now), "Hôm nay");
  assert.equal(relativeDueLabel("2026-09-01T09:00:00+07:00", now), "Ngày mai");
  assert.equal(relativeDueLabel("2026-08-29T09:00:00+07:00", now), "Quá hạn 2 ngày");
});

test('staff order links take precedence over matching contact in journey', () => {
  const orders = [{id:'linked-order', contact:'0903333841', ts:'2026-08-29'}];
  const directoryLinks = [{order_id:'linked-order', opportunity_id:'opp-2'}];
  assert.equal(buildCustomerJourney({opportunity, orders, directoryLinks, now}).counts.orders, 0);
  assert.equal(buildCustomerJourney({opportunity:{...opportunity,id:'opp-2',contact:'0911000000'}, orders, directoryLinks, now}).counts.orders, 1);
});

test('journey, directory and direct order links agree for shared contacts and conflicting records', () => {
  const a = {...opportunity, id:'a'}, b = {...opportunity, id:'b'};
  const orders = [
    {id:'shared', contact:a.contact}, {id:'manual/id',quote_id:'qb',ts:'2026-08-25',health:'blocked'},
    {id:'b-order',quote_id:'qb',contact:a.contact}, {id:'conflict',quote_id:'qa',partner_account_id:'pb'},
    {id:'cancelled',quote_id:'qa',status:'canceled'},
  ];
  const input = {opportunities:[a,b], orders, now, directoryLinks:[{order_id:'manual/id',opportunity_id:'a'}],
    quotes:[{id:'qa',opportunity_id:'a'}, {id:'qb',opportunity_id:'b',contact:a.contact}],
    partners:[{id:'pb',opportunity_id:'b',contact:a.contact}],
    samples:[{id:'ambiguous',phone:a.contact,status:'new'}]};
  const view = buildCustomerJourney({...input,opportunity:a});
  assert.deepEqual(view.counts,{samples:0,orders:1,quotes:1,recipes:0});
  assert.equal(view.partner,null);
  assert.equal(view.actions.find(action=>action.kind==='order-risk').href,'/admin/orders?order=manual%2Fid');
  assert.equal(view.timeline.find(event=>event.type==='order').href,'/admin/orders?order=manual%2Fid');
  assert.equal(buildCustomerJourney({...input,opportunity:b}).counts.orders,1);
});

test("completed orders keep their history without generating fulfillment alerts", () => {
  const orders = [
    {id:"done-stage", stage:"completed", status:"confirmed", health:"blocked"},
    {id:"done-status", stage:"packing", status:"completed", health:"waiting"},
    {id:"open", stage:"packing", status:"confirmed", health:"blocked"},
  ].map(order => ({...order, contact:opportunity.contact, ts:now.toISOString()}));
  const result = buildCustomerJourney({opportunity, orders, now});
  assert.equal(result.counts.orders, 3);
  assert.deepEqual(result.actions.filter(action => action.kind === "order-risk").map(action => action.sourceId), ["open"]);
});

test("dashboard quote actions target the specific quotation without executing it", async () => {
  const { journeyWorkHref } = await import("./customer-journey.js");
  const action = {opportunity:{id:"A&B"}, sourceId:"BG/01"};
  for (const fields of [{command:"open-quote"},{command:"convert-quote"},{kind:"quote-followup"}]) {
    const url = new URL(journeyWorkHref({...action,...fields}),"https://example.test");
    assert.equal(url.searchParams.get("opportunity"),"A&B");
    assert.equal(url.searchParams.get("quote"),"BG/01");
    assert.equal(url.hash,"#customer-quotes");
  }
  assert.equal(journeyWorkHref({...action,command:"create-quote"}),"/admin/pipeline?opportunity=A%26B");
});
