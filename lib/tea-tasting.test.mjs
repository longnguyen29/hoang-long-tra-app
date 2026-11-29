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

test("multiple sensory choices and custom text survive reopening and submission alongside old records", async () => {
  const { sensorySelection, submittedInfusion } = await import("./tea-tasting.js");
  const db = storage(), key = tastingKey("reviewer");
  const sheet = addInfusion({ ...newTasting(), tea: "Shan Mật" });
  const row = sheet.infusions[0];
  assert.deepEqual(submittedInfusion(row), row);
  row.taste = "Nhận xét từ phiếu cũ";
  row.aroma = { selected: ["Mật ong", "Hoa lài"], other: "Vỏ quýt" };
  row.color = { selected: ["Nâu đỏ", "Sáng trong"], other: null };
  assert.ok(validTasting(sheet));
  writeTasting(db, key, null, () => sheet);
  const restored = readTasting(db, key).infusions[0];
  assert.deepEqual(restored, row);
  const saved = submittedInfusion(restored);
  assert.deepEqual(saved.profiles.aroma, row.aroma);
  assert.equal(saved.aroma, "Mật ong · Hoa lài · Vỏ quýt");
  assert.equal(saved.color, "Nâu đỏ · Sáng trong");
  assert.equal(saved.taste, row.taste);
  assert.equal(sensorySelection(row.taste, []).other, row.taste);
  for (const selected of [["Mật ong", "Mật ong"], ["unknown"]]) {
    row.aroma = { selected, other: null };
    assert.ok(!validTasting(sheet));
  }
});
