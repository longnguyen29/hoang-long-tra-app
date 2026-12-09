import { POST as submitContactEnquiry } from "../event-enquiries/route.js";
import { allowedEventEnquiryOrigin, readEventEnquiryBody } from "@/lib/event-enquiry";
import { quickEnquiryInput } from "@/lib/quick-enquiry";

export const runtime = "nodejs";

export async function POST(request) {
  const fail = (error, status = 400) => Response.json({ ok: false, error }, {
    status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
  if (!allowedEventEnquiryOrigin(request)) return fail("invalid_request", 403);
  let input;
  try { input = quickEnquiryInput(await readEventEnquiryBody(request)); }
  catch (error) { return fail(["consent_required", "invalid_contact"].includes(error.message) ? error.message : "invalid_request"); }
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  // Same CRM transaction, throttling, duplicate handling, receipt and Telegram alert
  // as every other public enquiry — no new table.
  return submitContactEnquiry(new Request(request.url, { method: "POST", headers, body: JSON.stringify(input) }));
}
