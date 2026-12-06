import test from "node:test";
import assert from "node:assert/strict";
import { foldVietnamese, rankQuickJump } from "./quick-jump.js";

const items = [
  { href: "/a", label: "Đơn hàng", area: "Bán hàng" },
  { href: "/b", label: "Công nợ", area: "Tài chính" },
  { href: "/c", label: "Giá vốn & định giá", area: "Tài chính" },
];

test("folds Vietnamese diacritics and đ", () => {
  assert.equal(foldVietnamese("Đơn hàng Công nợ"), "don hang cong no");
});

test("matches without accents and ranks label prefix first", () => {
  assert.deepEqual(rankQuickJump(items, "cong no").map(i => i.href), ["/b"]);
  assert.deepEqual(rankQuickJump(items, "tai chinh").map(i => i.href), ["/b", "/c"]);
  assert.equal(rankQuickJump(items, "").length, 3);
  assert.equal(rankQuickJump(items, "zzz").length, 0);
});
