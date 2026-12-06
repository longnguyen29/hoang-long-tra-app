// Client-safe helpers for the /xuc-tien cooperation request form.
// Requests go to the existing, rate-limited /api/event-enquiries pipeline with
// intent "cooperation", so they reach the staff pipeline and Telegram without
// any new table. Structured fields are packed into the 700-character note.
export const REQUEST_TOPICS = [
  "Liên kết vùng nguyên liệu", "Bảo tồn chè cổ thụ", "Chuyển giao công nghệ chế biến",
  "Thương hiệu vùng & OCOP", "Xúc tiến thương mại & xuất khẩu", "Du lịch trà & văn hóa",
  "Đón đoàn công tác / khảo sát", "Khác",
];
export const REQUEST_ORG_TYPES = ["Chính quyền địa phương", "Cơ quan xúc tiến & hiệp hội", "Doanh nghiệp & nhà đầu tư", "Đối tác quốc tế", "Viện, trường & nhà khoa học"];

export function packCooperationNote({ orgType = "", topic = "", date = "", people = "", note = "" }) {
  const lines = [
    "[Xúc tiến] Đề nghị làm việc",
    orgType && `Loại đơn vị: ${orgType}`,
    topic && `Nội dung: ${topic}`,
    date && `Thời gian dự kiến: ${date}`,
    people && `Thành phần/số người: ${people}`,
    note && `Ghi chú: ${note}`,
  ].filter(Boolean);
  return lines.join("\n").slice(0, 700);
}

// Must equal EVENT_ENQUIRY_CAMPAIGN in lib/event-enquiry.js (server-only module).
export const EVENT_ENQUIRY_CAMPAIGN_ID = "event_contact_v1";
