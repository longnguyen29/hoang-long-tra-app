import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { PGlite } = await import(process.env.PGLITE_MODULE || "@electric-sql/pglite");

const migration = readFileSync(new URL("../supabase/migrations/20261206150000_leaf_intake_ledger.sql", import.meta.url), "utf8");

async function db(role = "manager") {
  const pg = new PGlite();
  await pg.exec(`
    create role anon; create role authenticated;
    create schema auth; create function auth.uid() returns uuid language sql as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
    create function public.is_staff() returns boolean language sql as $$ select true $$;
    create function public.is_staff_manager() returns boolean language sql as $$ select ${role === "manager"} $$;
    create table public.kv_store (key text, shared boolean, value text, updated_at timestamptz default now(), primary key (key, shared));
    create table public.tea_batches (id text primary key, code text not null unique, status text default 'draft');
  `);
  await pg.exec(migration);
  return pg;
}

test("import copies factory purchases once, keeps kv_store untouched", async () => {
  const pg = await db();
  const purchases = JSON.stringify([
    { id: "mt6tshc1m72az", farmerId: "x1", date: "2026-08-21T05:58:52.609Z", teaType: "Nguyên liệu tươi", grade: "1 tôm 1 lá", qty: 42, price: 45000, paid: true, notes: "Lá đều" },
    { id: "zero", farmerId: "x1", date: "2026-08-21T00:00:00Z", qty: 0, price: 1 },
  ]);
  await pg.query("insert into kv_store values ('hl-purchases', true, $1), ('hl-farmers', true, '[]')", [purchases]);
  const first = (await pg.query("select public.import_factory_leaf_records() r")).rows[0].r;
  assert.deepEqual(first, { growers: 0, purchases: 1 });
  const again = (await pg.query("select public.import_factory_leaf_records() r")).rows[0].r;
  assert.deepEqual(again, { growers: 0, purchases: 0 });
  const row = (await pg.query("select purchased_on::text d, qty_kg::float q, amount::float a, source, grower_label from leaf_purchases")).rows[0];
  assert.deepEqual(row, { d: "2026-08-21", q: 42, a: 1890000, source: "factory_app", grower_label: "Nông hộ từ app xưởng (x1)" });
  assert.equal((await pg.query("select value from kv_store where key='hl-purchases'")).rows[0].value, purchases);
});

test("yield view: leaf cost per finished kg", async () => {
  const pg = await db();
  await pg.exec(`insert into tea_batches (id, code) values ('b1', 'HL-01');
    update tea_batches set produced_kg = 20 where id = 'b1';
    insert into leaf_purchases (purchased_on, grower_label, qty_kg, price_per_kg, batch_id) values ('2026-08-01', 'A', 60, 40000, 'b1'), ('2026-08-02', 'B', 40, 50000, 'b1');`);
  const y = (await pg.query("select leaf_kg::float, leaf_cost::float, yield_pct::float, leaf_cost_per_dry_kg::float from leaf_batch_yield")).rows[0];
  assert.deepEqual(y, { leaf_kg: 100, leaf_cost: 4400000, yield_pct: 20, leaf_cost_per_dry_kg: 220000 });
});

test("only managers can import", async () => {
  const pg = await db("staff");
  await assert.rejects(pg.query("select public.import_factory_leaf_records()"), /manager_required/);
});
