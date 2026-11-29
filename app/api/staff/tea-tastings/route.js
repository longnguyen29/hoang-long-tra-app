import { isDeepStrictEqual } from "node:util";
import { authenticateStaffRequest } from "@/lib/staff-api-auth";
import { canReviewTastings, INFUSION_FIELDS, isTastingId, validTasting } from "@/lib/tea-tasting";

const TABLE = "tea_tasting_sheets";
const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const denied = () => reply({ error: "Bạn không có quyền thực hiện thao tác này." }, 403);
const unavailable = () => reply({ error: "Chưa kết nối được với sổ thử trà. Vui lòng thử lại." }, 503);

export async function GET(request) {
  const actor = await authenticateStaffRequest(request);
  if (!actor) return denied();
  const params = new URL(request.url).searchParams;
  const view = params.get("view") || "mine";
  const offset = Number(params.get("offset") || 0);
  if (!Number.isSafeInteger(offset) || offset < 0 || !["mine", "pending", "available", "customer"].includes(view)) {
    return reply({ error: "Danh sách không hợp lệ." }, 400);
  }
  if (view !== "mine" && !canReviewTastings(actor.staff)) return denied();
  let query = actor.admin.from(TABLE).select("id,tea,notes,infusions,submitted_at,approved_at,opportunity_id");
  if (view === "mine") query = query.eq("submitted_by", actor.user.id);
  if (view === "pending") query = query.is("approved_at", null);
  if (view === "available") query = query.not("approved_at", "is", null).is("opportunity_id", null);
  if (view === "customer") {
    const customer = params.get("customer");
    if (!customer) return reply({ error: "Chọn hồ sơ khách." }, 400);
    query = query.not("approved_at", "is", null).eq("opportunity_id", customer);
  }
  const { data, error } = await query.order("submitted_at", { ascending: false }).order("id").range(offset, offset + 19);
  return error ? unavailable() : reply({ rows: data });
}

export async function POST(request) {
  const actor = await authenticateStaffRequest(request);
  if (!actor) return denied();
  const body = await request.json().catch(() => null);
  if (!isTastingId(body?.id)) return reply({ error: "Phiếu thử trà không hợp lệ." }, 400);
  const table = actor.admin.from(TABLE);
  if (body.action === "submit") {
    if (!validTasting(body)) return reply({ error: "Kiểm tra tên trà và các lượt nước trước khi gửi." }, 400);
    const infusions = body.infusions.map(({ id, at, seconds, ...fields }) => ({
      id, at, seconds, ...Object.fromEntries(INFUSION_FIELDS.map(({ key }) => [key, fields[key]])),
    }));
    const record = { id: body.id, tea: body.tea.trim(), notes: body.notes, infusions, submitted_by: actor.user.id };
    const { error } = await table.insert(record);
    if (!error) return reply({ ok: true }, 201);
    if (error.code !== "23505") return unavailable();
    // A phone can close after the insert but before receiving its acknowledgment.
    const prior = await actor.admin.from(TABLE).select("tea,notes,infusions").eq("id", body.id).eq("submitted_by", actor.user.id).maybeSingle();
    if (prior.error) return unavailable();
    if (prior.data?.tea === record.tea && prior.data.notes === record.notes && isDeepStrictEqual(prior.data.infusions, infusions)) return reply({ ok: true });
    return reply({ error: "Mã phiếu đã được dùng cho nội dung khác." }, 409);
  }

  if (!canReviewTastings(actor.staff)) return denied();
  let mutation;
  if (body.action === "approve") {
    mutation = table.update({ approved_at: new Date().toISOString(), approved_by: actor.user.id }).eq("id", body.id).is("approved_at", null);
  } else if (body.action === "link" && typeof body.customer === "string" && body.customer.trim()) {
    mutation = table.update({ opportunity_id: body.customer }).eq("id", body.id).not("approved_at", "is", null).is("opportunity_id", null);
  } else return reply({ error: "Thao tác không hợp lệ." }, 400);
  const { data, error } = await mutation.select("id").maybeSingle();
  if (error?.code === "23503") return reply({ error: "Hồ sơ khách không còn tồn tại." }, 409);
  if (error) return unavailable();
  return data ? reply({ ok: true }) : reply({ error: "Trạng thái phiếu đã thay đổi. Tải lại danh sách." }, 409);
}
