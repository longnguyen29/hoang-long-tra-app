import test from "node:test";
import assert from "node:assert/strict";
import { outstandingAmount, receivableWorklist } from "./receivable-worklist.js";
const rows = [
  {id:"today",status:"open",due_at:"2026-12-01",total:100,paid:0},
  {id:"void",status:"void",due_at:"2026-11-01",total:100,paid:0},
  {id:"partial",status:"partial",due_at:"2026-11-03",total:100,paid:40},
  {id:"undated",status:"open",due_at:null,total:80,paid:0},
  {id:"closed",status:"paid",due_at:"2026-11-02",total:25,paid:25},
];
test("only positive overdue balances require collection, starting the day after the due date", () => {
  assert.deepEqual(receivableWorklist(rows,"overdue","2026-12-01").map(row=>row.id),["partial"]);
  assert.equal(outstandingAmount(rows[2]),60);
  assert.equal(outstandingAmount(rows[1]),0);
});
test("open work prioritizes dated balances while history retains void and paid entries", () => {
  assert.deepEqual(receivableWorklist(rows,"open","2026-12-01").map(row=>row.id),["partial","today","undated"]);
  assert.equal(receivableWorklist(rows,"all","2026-12-01"),rows);
});

test("history beyond the first page is included and a failed page is not a valid partial ledger", async () => {
  const {readReceivables} = await import("./receivable-worklist.js");
  const data=Array.from({length:501},(_,id)=>({id}));
  const client = fail => ({from(){return {select(){return this},order(){return this},range(start,end){
    return start && fail ? {error:"offline"} : {data:data.slice(start,end+1)};
  }}}});
  assert.deepEqual((await readReceivables(client(false))).data,data);
  assert.deepEqual(await readReceivables(client(true)),{error:"offline"});
});
