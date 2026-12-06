"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { EVENT_ENQUIRY_CAMPAIGN_ID, REQUEST_ORG_TYPES, REQUEST_TOPICS, packCooperationNote } from "@/lib/trade-promotion-request";
import styles from "../portal.module.css";

const ERRORS = {
  required: "Vui lòng nhập họ tên, đơn vị và số điện thoại hoặc email.",
  invalid_contact: "Kiểm tra lại số điện thoại hoặc email để Hoàng Long liên hệ lại.",
  invalid_request: "Kiểm tra thông tin trong biểu mẫu rồi gửi lại.",
  consent_required: "Vui lòng đồng ý để Hoàng Long lưu thông tin và liên hệ.",
  rate_limited: "Đã gửi nhiều đề nghị trong thời gian ngắn. Vui lòng chờ ít phút hoặc gọi trực tiếp.",
  unavailable: "Chưa xác nhận được đề nghị đã lưu. Thông tin vẫn còn trên trang; hãy thử lại hoặc gọi 0903 333 841.",
};

const empty = { name: "", position: "", business: "", contact: "", orgType: "", topic: "", date: "", people: "", note: "", website: "" };

export default function CooperationRequest({ initialTopic = "" }) {
  const [form, setForm] = useState({ ...empty, topic: REQUEST_TOPICS.includes(initialTopic) ? initialTopic : initialTopic ? "Khác" : "", note: initialTopic && !REQUEST_TOPICS.includes(initialTopic) ? `Chương trình: ${initialTopic}` : "" });
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(null);
  const requestId = useRef("");
  const update = (key, value) => { setForm(current => ({ ...current, [key]: value })); setError(""); requestId.current = ""; };

  async function submit(event) {
    event.preventDefault();
    if (sending) return;
    if (!form.name.trim() || !form.business.trim() || !form.contact.trim()) { setError("required"); return; }
    if (!consent) { setError("consent_required"); return; }
    setSending(true); setError("");
    try {
      if (!requestId.current) requestId.current = crypto.randomUUID();
      const name = form.position.trim() ? `${form.name.trim()} (${form.position.trim()})` : form.name.trim();
      const response = await fetch("/api/event-enquiries", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: requestId.current, consent: true, website: form.website,
          name: name.slice(0, 80), business: form.business.trim().slice(0, 120), contact: form.contact.trim(),
          intent: "cooperation", note: packCooperationNote(form),
          attribution: { source: "website", medium: "owned", campaign: EVENT_ENQUIRY_CAMPAIGN_ID },
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.ok === true && result.requestId === requestId.current) setSaved(result.reference || "");
      else setError(Object.hasOwn(ERRORS, result.error) ? result.error : "unavailable");
    } catch { setError("unavailable"); }
    finally { setSending(false); }
  }

  if (saved !== null) return <div className={styles.formDone} role="status">
    <CheckCircle2 aria-hidden="true"/>
    <h2>Đã nhận đề nghị làm việc</h2>
    <p>Mã tiếp nhận <b>{saved}</b>. Hoàng Long sẽ liên hệ qua {form.contact} trong giờ làm việc để thống nhất nội dung và lịch.</p>
    <button type="button" className={styles.secondary} onClick={() => { setSaved(null); setForm(empty); setConsent(false); requestId.current = ""; }}>Gửi đề nghị khác</button>
  </div>;

  const remaining = 700 - packCooperationNote(form).length;
  return <form className={styles.form} onSubmit={submit} noValidate>
    <h2>Thông tin đề nghị</h2>
    <div className={styles.formRow}>
      <label><span>Họ và tên *</span><input autoComplete="name" maxLength={60} value={form.name} onChange={e => update("name", e.target.value)} disabled={sending} aria-invalid={error === "required" && !form.name.trim()}/></label>
      <label><span>Chức vụ</span><input autoComplete="organization-title" maxLength={30} value={form.position} onChange={e => update("position", e.target.value)} disabled={sending}/></label>
    </div>
    <label><span>Cơ quan / đơn vị *</span><input autoComplete="organization" maxLength={120} value={form.business} onChange={e => update("business", e.target.value)} disabled={sending} aria-invalid={error === "required" && !form.business.trim()}/></label>
    <div className={styles.formRow}>
      <label><span>Loại đơn vị</span><select value={form.orgType} onChange={e => update("orgType", e.target.value)} disabled={sending}><option value="">Chọn…</option>{REQUEST_ORG_TYPES.map(item => <option key={item}>{item}</option>)}</select></label>
      <label><span>Điện thoại hoặc email *</span><input inputMode="email" autoComplete="tel" maxLength={120} value={form.contact} onChange={e => update("contact", e.target.value)} disabled={sending} aria-invalid={error === "invalid_contact" || (error === "required" && !form.contact.trim())}/></label>
    </div>
    <label><span>Nội dung làm việc</span><select value={form.topic} onChange={e => update("topic", e.target.value)} disabled={sending}><option value="">Chọn…</option>{REQUEST_TOPICS.map(item => <option key={item}>{item}</option>)}</select></label>
    <div className={styles.formRow}>
      <label><span>Thời gian dự kiến</span><input maxLength={60} placeholder="VD: tuần 2 tháng 1/2027" value={form.date} onChange={e => update("date", e.target.value)} disabled={sending}/></label>
      <label><span>Thành phần / số người</span><input maxLength={80} placeholder="VD: đoàn 6 người, Sở NN&MT" value={form.people} onChange={e => update("people", e.target.value)} disabled={sending}/></label>
    </div>
    <label><span>Ghi chú <small>{Math.max(0, remaining)} ký tự còn lại</small></span><textarea rows={4} maxLength={500} value={form.note} onChange={e => update("note", e.target.value)} disabled={sending}/></label>
    <label className={styles.honeypot} aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e => update("website", e.target.value)}/></label>
    <label className={styles.consent}><input type="checkbox" checked={consent} onChange={e => { setConsent(e.target.checked); setError(""); }} disabled={sending}/><span>Tôi đồng ý để Trà Hoàng Long lưu thông tin trên và liên hệ trả lời đề nghị này.</span></label>
    {error && <p className={styles.formError} role="alert">{ERRORS[error]}</p>}
    <button type="submit" className={styles.primary} disabled={sending}><Send aria-hidden="true"/>{sending ? "Đang gửi…" : "Gửi đề nghị làm việc"}</button>
  </form>;
}
