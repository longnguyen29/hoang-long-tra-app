import test from "node:test";
import assert from "node:assert/strict";
import { EVENT_ENQUIRY_CAMPAIGN } from "./event-enquiry.js";
import { EVENT_ENQUIRY_CAMPAIGN_ID, packCooperationNote, REQUEST_ORG_TYPES } from "./trade-promotion-request.js";
import { AUDIENCES, NATIONAL_FIGURES, TEA_REGIONS, PROGRAMMES } from "./trade-promotion.js";

test("portal form uses the campaign the enquiry API accepts", () => {
  assert.equal(EVENT_ENQUIRY_CAMPAIGN_ID, EVENT_ENQUIRY_CAMPAIGN);
  assert.deepEqual(REQUEST_ORG_TYPES, AUDIENCES.map(a => a.title));
});

test("cooperation note stays within the 700-character API limit", () => {
  const note = packCooperationNote({ orgType: "Chính quyền địa phương", topic: "Bảo tồn chè cổ thụ", date: "01/2027", people: "6", note: "x".repeat(900) });
  assert.ok(note.length <= 700);
  assert.match(note, /^\[Xúc tiến\]/);
  assert.match(note, /Loại đơn vị: Chính quyền địa phương/);
});

test("every public figure and region cites an https source", () => {
  for (const item of [...NATIONAL_FIGURES, ...TEA_REGIONS]) assert.match(item.url, /^https:\/\//);
  assert.equal(PROGRAMMES.length, 6);
  assert.equal(new Set(TEA_REGIONS.map(r => r.id)).size, TEA_REGIONS.length);
});
