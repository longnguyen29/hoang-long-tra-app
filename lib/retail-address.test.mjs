import test from "node:test";
import assert from "node:assert/strict";
import { VIETNAM_PROVINCES, formatRetailAddress } from "./retail-address.js";

test("province selector has 34 distinct current names", () => {
  assert.equal(VIETNAM_PROVINCES.length, 34);
  assert.equal(new Set(VIETNAM_PROVINCES).size, 34);
  for (const name of ["Tuyên Quang", "Hà Nội", "Hồ Chí Minh", "Đồng Nai"]) assert.ok(VIETNAM_PROVINCES.includes(name));
  assert.ok(!VIETNAM_PROVINCES.includes("Hà Giang"));
});

test("format address without silently rewriting ward or historic address", () => {
  assert.equal(formatRetailAddress({ street: " 12 đường A ", ward: " Xã B ", province: "Hà Nội", legacy: "Huyện C" }), "12 đường A, Xã B, Hà Nội (Địa chỉ cũ: Huyện C)");
  assert.equal(formatRetailAddress({ street: "12 đường A", ward: "Xã B", province: "Hà Nội" }), "12 đường A, Xã B, Hà Nội");
  for (const draft of [{}, {street:"A",ward:"",province:"Hà Nội"}, {street:"A",ward:"B",province:"Hà Giang"}, {street:"x".repeat(1000),ward:"B",province:"Hà Nội"}]) assert.equal(formatRetailAddress(draft), "");
});
