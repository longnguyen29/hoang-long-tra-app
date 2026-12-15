import { POST as submitContactEnquiry } from "../event-enquiries/route.js";
import { allowedEventEnquiryOrigin, readEventEnquiryBody } from "@/lib/event-enquiry";
import { giftEnquiryInput } from "@/lib/gift-sets";

export const runtime = "nodejs";
const fail = (error, status = 400) => Response.json({ ok: false, error }, {
  status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
});

// Corporate gift-box quotes reuse the event enquiry intake (rate limits,
// contact checks, CRM transaction); only the note structure is gift-specific.
export async function POST(request) {
  if (!allowedEventEnquiryOrigin(request)) return fail("invalid_request", 403);
  let input;
  try { input = giftEnquiryInput(await readEventEnquiryBody(request)); }
  catch (error) { return fail(error.message === "consent_required" ? error.message : "invalid_request"); }
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  return submitContactEnquiry(new Request(request.url, { method: "POST", headers, body: JSON.stringify(input) }));
}
