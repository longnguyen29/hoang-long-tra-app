# Sample follow-up

One follow-up is scheduled seven days after actual dispatch, for sample requests
and pure sample orders created after `sample_followup_settings.starts_at`.
Existing requests/orders are not backfilled. A request's first `sent_at` and each
source's unique queue receipt keep status toggles from restarting its timer.
Order classification uses catalogue product IDs with `line=sample`; free-text
legacy test packs and mixed commercial/sample orders are not guessed.

Staff see **Hỏi thăm mẫu thử** on Dashboard and Order book. They can preview the
message, add notes, record feedback/contact, stop, switch an individual record to
Telegram-only, or pause automation. Recorded feedback, do-not-contact, closed
relationships, a later commercial order and delivery problems suppress sending.
SMS replies are not automatically imported: record them in the panel/Pipeline.

SMS uses the existing encrypted Android gateway. Only a complete Vietnamese
mobile number is accepted. Sending runs 09:00–18:00 Vietnam time, up to three
attempts with at least three hours between definite rejections. Accepted messages
are never retried. Timeout/ambiguous provider responses and unconfirmed receipts
require checking the sending phone. A successful gateway response means queued
for the phone, not confirmed customer delivery. Telegram reports queued SMS,
exhausted failures, or uncertain results after the active lease expires.

Deployment: apply additive migrations 0078 and 0079, deploy the protected
`/api/cron/sample-followups` route, then activate `hoang-long-sample-followups` in
`cron.job`. The paused job checks every ten minutes and calls only when work is
due, reusing Vault `hoang_long_sms_retry_cron` and the production
`SMS_RETRY_CRON_SECRET`. Never copy credential values into source, SQL or logs.
The laptop and browser do not need to remain open.

Validation: `tests/sample-followup.test.mjs` mocks all external sends;
`tests/sql/sample-followups.sql` runs transactional fixtures and rolls back.
Do not invoke the live sending endpoint or seed customer messages for QA.

Telegram reminders open the specific sample follow-up in the staff order book.
The link contains the queue UUID. An employee opening it from a signed-out
browser signs in first, then the normal orders workspace permission applies.
The focused view reads one record, including its latest status and notes.
Staff can record a reply and tasting notes together, or return to the full queue.
Old reminders continue to open the full queue. Opening a reminder is read-only.

### Ghi nhận bàn giao bộ mẫu

Từ bàn điều phối, mở **Mẫu chờ bàn giao → Xem phiếu**, kiểm tra bộ trà,
người nhận, số điện thoại và địa chỉ. Khi đơn vị vận chuyển đã nhận hàng,
chọn **Đã giao cho đơn vị vận chuyển**. Có thể làm ngay trong chi tiết việc
cần xử lý hoặc trong cơ hội bán hàng liên kết nếu có quyền sổ đơn.
Lưu yêu cầu, in nhãn hay nhập thông tin vận chuyển đều chưa xác nhận bàn giao.
Thời điểm gửi do cơ sở dữ liệu ghi nhận. Với mẫu đủ điều kiện, hệ thống dùng
thời điểm này để lên lịch hỏi thăm sau bảy ngày. Hai người mở cùng một phiếu
chỉ có thể ghi nhận chuyển từ trạng thái mới sang đã gửi một lần.
