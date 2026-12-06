import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { PGlite } = await import(process.env.PGLITE_MODULE || "@electric-sql/pglite");
const sql = readFileSync(new URL("../supabase/migrations/20261206170000_factory_archive_read.sql", import.meta.url), "utf8");

async function db(staff) {
  const pg = new PGlite();
  await pg.exec(`create role anon; create role authenticated; create schema auth;
    create function auth.uid() returns uuid language sql as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
    create function public.is_staff() returns boolean language sql as $$ select ${staff} $$;
    create table public.kv_store (key text, shared boolean, value text, updated_at timestamptz default now(), primary key (key, shared));
    insert into kv_store values ('hl-machines', true, '[{"id":"m1","name":"Máy hấp"}]', now()), ('hl-bad', true, 'not json', now()), ('other', true, '[1]', now()), ('hl-private', false, '[2]', now());`);
  await pg.exec(sql);
  return pg;
}

test("staff get every shared hl-* collection, read-only, bad JSON tolerated", async () => {
  const pg = await db(true);
  const r = (await pg.query("select public.factory_archive() r")).rows[0].r;
  assert.deepEqual(Object.keys(r).sort(), ["hl-bad", "hl-machines"]);
  assert.equal(r["hl-machines"].items[0].name, "Máy hấp");
  assert.equal(r["hl-bad"].unreadable, true);
});

test("non-staff are refused", async () => {
  const pg = await db(false);
  await assert.rejects(pg.query("select public.factory_archive()"), /staff_required/);
});
