import { POST as submitContactEnquiry } from "../event-enquiries/route.js";
import { allowedEventEnquiryOrigin, readEventEnquiryBody } from "@/lib/event-enquiry";
import { normalizeSpec, specNote, SCENTS } from "@/lib/custom-tea";
import { estimatePrice } from "@/lib/custom-tea-pricing";

export const runtime = "nodejs";

// A custom-tea spec becomes one quote enquiry in the existing CRM pipeline
// (origin check, throttling, dedupe, receipt, Telegram alert). No new table.
export async function POST(request) {
  const fail = (error, status = 400) => Response.json({ ok: false, error }, {
    status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
  if (!allowedEventEnquiryOrigin(request)) return fail("invalid_request", 403);
  let raw, spec;
  try { raw = await readEventEnquiryBody(request); spec = normalizeSpec(raw?.spec); }
  catch { return fail("invalid_request"); }
  const input = {
    requestId: raw.requestId, name: raw.name, business: raw.business ?? "", contact: raw.contact,
    intent: "quote", note: specNote(spec, "/dat-tra-rieng", estimatePrice(spec, SCENTS.find(x => x.id === spec.scent)?.ratio || 100)), consent: raw.consent, website: raw.website ?? "",
    attribution: { source: "website", medium: "owned", campaign: "event_contact_v1" },
  };
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  return submitContactEnquiry(new Request(request.url, { method: "POST", headers, body: JSON.stringify(input) }));
}
