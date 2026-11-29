import test from "node:test";
import assert from "node:assert/strict";
import { newTasting, addInfusion, readTasting, writeTasting, tastingKey, validTasting, canReviewTastings } from "./tea-tasting.js";

const storage = () => {
  const saved = new Map();
  return { getItem: key => saved.get(key) ?? null, setItem: (key, val) => saved.set(key, val), removeItem: key => saved.delete(key) };
};

test("opening a fresh draft requires only the first infusion, then survives a fresh read", () => {
  const db = storage(), key = tastingKey("staff-a");
  const first = writeTasting(db, key, null, () => addInfusion(newTasting()));
  assert.equal(first.infusions.length, 1);
  assert.ok(validTasting(first, true));
  assert.ok(!validTasting(first));
  const updated = writeTasting(db, key, first.id, current => ({ ...current, tea: "Shan Mật", notes: "Hậu ngọt" }));
  const second = writeTasting(db, key, first.id, addInfusion);
  assert.deepEqual(readTasting(db, key), second);
  assert.deepEqual(second.infusions[0], updated.infusions[0]);
  assert.ok(validTasting(second));
  assert.equal(readTasting(db, tastingKey("staff-b")), null);
});

test("old tab cannot resurrect a sent draft or remove a new one", () => {
  const db = storage(), key = tastingKey("tester");
  const old = writeTasting(db, key, null, () => addInfusion(newTasting()));
  writeTasting(db, key, old.id, () => null);
  const fresh = writeTasting(db, key, null, () => addInfusion(newTasting()));
  assert.throws(() => writeTasting(db, key, old.id, () => null));
  assert.equal(readTasting(db, key).id, fresh.id);
});

test("invalid input, duplicate infusions and unreadable drafts are rejected", () => {
  const sheet = addInfusion({ ...newTasting(), tea: "Lục Trà Mộc" });
  assert.ok(validTasting(sheet));
  const row = sheet.infusions[0];
  for (const bad of [{ seconds: "-1" }, { aroma: "a".repeat(601) }, { at: "?" }, { id: "x" }]) {
    assert.ok(!validTasting({ ...sheet, infusions: [{ ...row, ...bad }] }));
  }
  assert.ok(!validTasting({ ...sheet, infusions: [row, row] }));
  const db = storage();
  db.setItem("bad", "{}");
  assert.throws(() => writeTasting(db, "bad", null, () => sheet));
  assert.equal(db.getItem("bad"), "{}");
});

test("review requires customer workspace access and a manager or admin role", () => {
  assert.ok(canReviewTastings({ role: "admin" }));
  assert.ok(canReviewTastings({ role: "manager", workspace_modules: ["work", "pipeline"] }));
  for (const staff of [null, { role: "employee" }, { role: "manager", workspace_modules: ["work"] }]) {
    assert.ok(!canReviewTastings(staff));
  }
});
