import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { authenticateManagerRequest } from '@/lib/staff-api-auth';
import { buildAssistantRequest, normalizeAssistantText, parseAssistantResponse } from '@/lib/assistant-extract';
import { callClaude, claudeConfigured, claudeModel } from '@/lib/claude';

export async function POST(request) {
  let auth;
  try { auth = await authenticateManagerRequest(request); } catch { return NextResponse.json({ error: 'auth_unavailable' }, { status: 503 }); }
  if (!auth) return NextResponse.json({ error: 'not_authenticated' }, { status: 401 });

  if (!claudeConfigured()) return NextResponse.json({ error: 'ai_not_configured' }, { status: 503 });
  let text;
  try {
    if (Number(request.headers.get('content-length') || 0) > 60000) throw new Error('invalid_input');
    const raw = await request.text();
    if (raw.length > 60000) throw new Error('invalid_input');
    text = normalizeAssistantText(JSON.parse(raw));
  } catch { return NextResponse.json({ error: 'invalid_input' }, { status: 400 }); }

  const model = claudeModel('assistant');
  const safetyIdentifier = createHash('sha256').update(auth.user.id).digest('hex');
  let runId;
  try {
    const result = await auth.admin.rpc('reserve_assistant_ai_run', { p_user_id: auth.user.id, p_model: model });
    if (result.error) throw result.error;
    runId = result.data;
  } catch { return NextResponse.json({ error: 'rate_limit_unavailable' }, { status: 503 }); }
  if (!runId) return NextResponse.json({ error: 'rate_limited' }, { status: 429 });

  const ai = await callClaude(buildAssistantRequest({ text, model, safetyIdentifier }));
  if (!ai.ok) return NextResponse.json({ error: ai.code }, { status: ai.code === 'ai_not_configured' ? 503 : 502 });
  const payload = ai.payload;

  let result;
  try { result = parseAssistantResponse(payload, text); } catch (error) {
    return NextResponse.json({ error: error.message === 'ai_refused' ? 'ai_refused' : 'invalid_ai_response' }, { status: 502 });
  }
  // Retain usage only, never the source conversation, customer data or model output.
  try {
    await auth.admin.from('growth_ai_runs').update({ input_tokens: result.usage.inputTokens, output_tokens: result.usage.outputTokens }).eq('id', runId).eq('user_id', auth.user.id);
  } catch { /* AI output remains usable even if accounting metadata cannot be updated. */ }
  return NextResponse.json({ ...result, model });
}
