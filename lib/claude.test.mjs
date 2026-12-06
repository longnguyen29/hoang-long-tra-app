import test from "node:test";
import assert from "node:assert/strict";
import { buildStructuredRequest, callClaude, claudeModel, readStructuredOutput, readUsage } from "./claude.js";

test("model resolution: feature env > global env > default", () => {
  assert.equal(claudeModel("growth", {}), "claude-sonnet-5-5");
  assert.equal(claudeModel("growth", { CLAUDE_MODEL: "claude-haiku-5-5" }), "claude-haiku-5-5");
  assert.equal(claudeModel("growth", { CLAUDE_MODEL: "x", CLAUDE_GROWTH_MODEL: "claude-opus-5-5" }), "claude-opus-5-5");
});

test("structured request forces exactly one tool and omits empty metadata", () => {
  const body = buildStructuredRequest({ model: "m", system: "s", input: { a: 1 }, name: "out", schema: { type: "object" } });
  assert.deepEqual(body.tool_choice, { type: "tool", name: "out" });
  assert.equal(body.messages[0].content, "{\"a\":1}");
  assert.equal(body.metadata, undefined);
});

test("reads tool output and fails closed", () => {
  const ok = { stop_reason: "tool_use", content: [{ type: "text", text: "hi" }, { type: "tool_use", name: "out", input: { x: 1 } }], usage: { input_tokens: 5, output_tokens: 7 } };
  assert.deepEqual(readStructuredOutput(ok, "out"), { x: 1 });
  assert.deepEqual(readUsage(ok), { inputTokens: 5, outputTokens: 7 });
  assert.throws(() => readStructuredOutput({ stop_reason: "refusal", content: [] }, "out"), /ai_refused/);
  assert.throws(() => readStructuredOutput({ ...ok, stop_reason: "max_tokens" }, "out"), /invalid_ai_response/);
  assert.throws(() => readStructuredOutput(ok, "other"), /invalid_ai_response/);
});

test("callClaude never throws and maps failures to stable codes", async () => {
  assert.equal((await callClaude({}, { env: {} })).code, "ai_not_configured");
  const env = { ANTHROPIC_API_KEY: "k" };
  const down = await callClaude({}, { env, fetchImpl: async () => { throw new Error("net"); } });
  assert.equal(down.code, "ai_unreachable");
  const bad = await callClaude({}, { env, fetchImpl: async () => new Response(JSON.stringify({ error: { type: "rate_limit_error" } }), { status: 429 }) });
  assert.equal(bad.code, "ai_failed"); assert.equal(bad.providerCode, "rate_limit_error");
  let sent;
  const good = await callClaude({ a: 1 }, { env, fetchImpl: async (url, init) => { sent = init; return new Response("{\"content\":[]}", { status: 200 }); } });
  assert.equal(good.ok, true);
  assert.equal(sent.headers["x-api-key"], "k");
  assert.equal(sent.headers["anthropic-version"], "2023-06-01");
});
