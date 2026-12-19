import { staffPageSession } from "@/lib/staff-page-session";
import { callAI } from "@/lib/call-ai.mjs";

export const maxDuration = 120;
const fail = status => Response.json({error: true}, {status});

export async function POST(request) {
  const origin=request.headers.get("origin");
  if (!origin || origin !== "https://"+request.headers.get("host") && origin !== new URL(request.url).origin ||
      request.headers.get("x-call-consent") !== "yes") return fail(403);
  const { user, staff } = await staffPageSession();
  if (!user || staff?.role !== "admin") return fail(403);
  if (Number(request.headers.get("content-length")) > 3200000) return fail(413);
  const body=await request.blob();
  if(body.size>3200000)return fail(413);
  return callAI(body.type==="audio/wav" ? body : await body.text());
}
