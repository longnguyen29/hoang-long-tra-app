// Shared Claude (Anthropic Messages API) client for every staff AI feature.
// One place for the key, model defaults, structured output, timeouts and
// error codes, so routes stay small and behave the same way.
//
// Structured output uses a single forced tool: Claude must answer by calling
// `name` with arguments matching `schema`, which the API validates as JSON.

export const CLAUDE_API_URL = "https://api.anthropic.com/v1/messages";
export const CLAUDE_API_VERSION = "2023-06-01";

// Defaults can be overridden per feature in Vercel env without a deploy.
export const CLAUDE_MODELS = {
  assistant: "claude-sonnet-5-5",
  growth: "claude-sonnet-5-5",
  memory: "claude-sonnet-5-5",
};

const FEATURE_ENV = {
  assistant: "CLAUDE_ASSISTANT_MODEL",
  growth: "CLAUDE_GROWTH_MODEL",
  memory: "CLAUDE_MEMORY_MODEL",
};

export function claudeApiKey(env = process.env) {
  return env.ANTHROPIC_API_KEY?.trim() || "";
}

export function claudeConfigured(env = process.env) {
  return Boolean(claudeApiKey(env));
}

export function claudeModel(feature, env = process.env) {
  return env[FEATURE_ENV[feature]]?.trim() || env.CLAUDE_MODEL?.trim() || CLAUDE_MODELS[feature] || CLAUDE_MODELS.assistant;
}

/**
 * Build a Messages API body that forces one structured tool call.
 * `userId` should be an opaque hash — never an email or phone number.
 */
export function buildStructuredRequest({ model, system, input, name, description = "", schema, maxTokens = 2000, userId = "" }) {
  const body = {
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: typeof input === "string" ? input : JSON.stringify(input) }],
    tools: [{ name, description: description || `Trả kết quả có cấu trúc (${name}).`, input_schema: schema }],
    tool_choice: { type: "tool", name },
  };
  if (userId) body.metadata = { user_id: String(userId).slice(0, 256) };
  return body;
}

/** Pull the structured tool arguments out of a Messages API response. */
export function readStructuredOutput(payload, name) {
  if (!payload || typeof payload !== "object") throw new Error("invalid_ai_response");
  if (payload.stop_reason === "refusal") throw new Error("ai_refused");
  if (payload.stop_reason === "max_tokens") throw new Error("invalid_ai_response");
  const blocks = Array.isArray(payload.content) ? payload.content : [];
  const call = blocks.find(block => block?.type === "tool_use" && (!name || block.name === name));
  if (!call || !call.input || typeof call.input !== "object") throw new Error("invalid_ai_response");
  return call.input;
}

export function readUsage(payload) {
  return {
    inputTokens: Math.max(0, Number(payload?.usage?.input_tokens) || 0),
    outputTokens: Math.max(0, Number(payload?.usage?.output_tokens) || 0),
  };
}

/**
 * Send a request to Claude. Resolves to `{ ok, status, payload, code }`.
 * Never throws: routes map `code` to their own user-facing error.
 *   code: "ai_not_configured" | "ai_unreachable" | "ai_failed" | null
 */
export async function callClaude(body, { timeoutMs = 45000, env = process.env, fetchImpl = fetch } = {}) {
  const key = claudeApiKey(env);
  if (!key) return { ok: false, status: 503, payload: null, code: "ai_not_configured" };
  let response;
  try {
    response = await fetchImpl(CLAUDE_API_URL, {
      method: "POST",
      headers: {
        "x-api-key": key,
        "anthropic-version": CLAUDE_API_VERSION,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    return { ok: false, status: 502, payload: null, code: "ai_unreachable" };
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const providerCode = payload?.error?.type || "other";
    return { ok: false, status: response.status, payload, code: "ai_failed", providerCode };
  }
  return { ok: true, status: response.status, payload, code: null };
}

/** Vietnamese staff-facing messages for every AI error code (old OpenAI codes kept for stored rows). */
export const AI_ERROR_MESSAGES = {
  ai_not_configured: "Claude chưa được bật. Thêm ANTHROPIC_API_KEY trên Vercel để dùng tính năng này.",
  ai_unreachable: "Chưa kết nối được tới Claude. Hãy thử lại sau ít phút.",
  ai_failed: "Claude chưa xử lý được yêu cầu. Hãy thử lại hoặc rút gọn nội dung.",
  ai_refused: "Claude từ chối xử lý nội dung này. Hãy kiểm tra lại đoạn văn bản.",
  invalid_ai_response: "Kết quả trả về chưa đúng định dạng. Hãy thử lại.",
  openai_not_configured: "Claude chưa được bật. Thêm ANTHROPIC_API_KEY trên Vercel để dùng tính năng này.",
  openai_unreachable: "Chưa kết nối được tới Claude. Hãy thử lại sau ít phút.",
  openai_failed: "Claude chưa xử lý được yêu cầu. Hãy thử lại hoặc rút gọn nội dung.",
};
