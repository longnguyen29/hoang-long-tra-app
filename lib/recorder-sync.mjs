import { createHash, randomBytes } from "node:crypto";

export const hash = value => createHash("sha256").update(value).digest("hex");
export const secret = bytes => randomBytes(bytes).toString("hex");
export const tokenOf = header => /^Bearer ([a-f0-9]{64})$/.exec(header||"")?.[1];

export function recording(input) {
  if (input.consent !== true || typeof input.id!=="string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(input.id) ||
      !Number.isSafeInteger(input.size) || input.size<32 || input.size>50000000 ||
      !Number.isSafeInteger(input.calledAt) || input.calledAt<1 || input.calledAt>8640000000000000) return null;
  const source=["Zalo","Điện thoại","Gặp trực tiếp","Khác"].includes(input.source) ? input.source : "Khác";
  const contact=typeof input.contact==="string" ? Array.from(input.contact.trim()).slice(0,160).join("") : "";
  return {recorder_id:input.id,called_at:new Date(input.calledAt).toISOString(),source,contact:contact||"Cuộc gọi Android"};
}

export function waiting(state) {
  return {summary:state==="manual"?"Đã lưu âm thanh. Chọn Chép lại thành bản mới để xử lý trên web.":"Đã lưu âm thanh · đang chờ AI xử lý.",
    tags:[],tasks:[],decisions:[],check:[]};
}
