"use client";

// "Hỏi nhanh" — one question at a time, on every public page.
// 1. What do you need?  2. How big?  3. Name + Zalo number (asked last, once the visitor has started).
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, MessageCircle, X } from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { QUICK_ENQUIRY_NEEDS, QUICK_ENQUIRY_ZALO, quickEnquiryNeed, quickEnquiryVisible } from "@/lib/quick-enquiry";
import { GIFT_NOTE_LIMIT, teaRate, validGiftQuantity } from "@/lib/gift-boxes";
import styles from "./QuickEnquiry.module.css";

const COPY = {
  vi: {
    launcher: "Hỏi nhanh", title: "Hỏi Trà Hoàng Long", step: (n) => `Bước ${n}/3`,
    q1: "Anh/chị cần gì?", q3: "Nhà gọi lại cho anh/chị qua Zalo",
    name: "Tên anh/chị", phone: "Số Zalo", phoneHint: "Nhà chỉ dùng số này để trả lời yêu cầu.",
    consent: "Tôi đồng ý để Hoàng Long lưu thông tin trên và liên hệ trả lời nhu cầu này.",
    send: "Gửi yêu cầu", sending: "Đang gửi…", back: "Quay lại", close: "Đóng",
    doneTitle: "Đã nhận yêu cầu", doneBody: "Nhà sẽ nhắn lại qua Zalo trong giờ làm việc. Mã yêu cầu:",
    zaloNow: "Nhắn Zalo ngay · 0903 333 841",
    errors: {
      invalid_contact: "Kiểm tra lại số Zalo giúp Nhà.",
      consent_required: "Vui lòng đồng ý lưu thông tin để gửi. Anh/chị vẫn có thể nhắn Zalo trực tiếp.",
      rate_limited: "Anh/chị vừa gửi nhiều yêu cầu. Vui lòng chờ một lúc hoặc nhắn Zalo trực tiếp.",
      invalid_request: "Kiểm tra lại thông tin rồi gửi lại.",
      unavailable: "Chưa gửi được. Thông tin vẫn còn đây; thử lại hoặc nhắn Zalo trực tiếp.",
    },
  },
  en: {
    launcher: "Quick question", title: "Ask Hoàng Long Tea", step: (n) => `Step ${n} of 3`,
    q1: "What do you need?", q3: "We'll reply on Zalo",
    name: "Your name", phone: "Zalo / phone number", phoneHint: "Used only to answer this request.",
    consent: "I agree that Hoàng Long may save these details and contact me about this enquiry.",
    send: "Send", sending: "Sending…", back: "Back", close: "Close",
    doneTitle: "Request received", doneBody: "We'll message you on Zalo during working hours. Reference:",
    zaloNow: "Message on Zalo · 0903 333 841",
    errors: {
      invalid_contact: "Please check your number.",
      consent_required: "Please agree to save your details. You can also message us on Zalo directly.",
      rate_limited: "You've sent several requests. Please wait a little or message us on Zalo.",
      invalid_request: "Please check the details and try again.",
      unavailable: "Not sent yet. Your details are still here; try again or message us on Zalo.",
    },
  },
};
const FOREIGN = /^\/(en|ja|zh|ru)(\/|$)/;

export default function QuickEnquiry({ giftSet, giftTea, giftQuantity, giftEstimate, buttonClass }) {
  const giftBox = giftSet?.box;
  const pathname = usePathname() || "/";
  const { locale } = useLocale();
  const lang = FOREIGN.test(pathname) || locale === "en" ? "en" : "vi";
  const t = COPY[lang];
  const [open, setOpen] = useState(false);
  const firstStep = giftBox ? 3 : 1;
  const Panel = giftBox ? "dialog" : "div";
  const [note, setNote] = useState("");
  const vi = lang === "vi";
  const [step, setStep] = useState(firstStep);
  const [needId, setNeedId] = useState(giftBox ? "gift" : "");
  const [scale, setScale] = useState("");
  const [form, setForm] = useState({ name: "", phone: "", website: "" });
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(null);
  const requestId = useRef("");
  const dialog = useRef(null);
  const launcher = useRef(null);
  const need = quickEnquiryNeed(needId);

  useEffect(() => {
    if (giftBox) {
      requestId.current = "";
      setConsent(false);
      setError("");
    }
  }, [giftSet, giftTea, giftQuantity]);

  useEffect(() => {
    if (giftBox && open) {
      dialog.current?.showModal();
      dialog.current?.querySelector("input[name=name]")?.focus();
      return;
    }
    if (!open) return;
    const onKey = (event) => { if (event.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    dialog.current?.querySelector("button, input")?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open, step, saved, giftBox]);

  if (!giftBox && !quickEnquiryVisible(pathname)) return null;

  function close() {
    if (giftBox && sending) return;
    if (giftBox) dialog.current?.close();
    setOpen(false);
    if (saved) {
      setNote("");
      setSaved(null);
      setStep(firstStep);
      setNeedId(giftBox ? "gift" : "");
      setScale("");
      setForm({ name: "", phone: "", website: "" });
      setConsent(false);
      requestId.current = "";
    }
    requestAnimationFrame(() => launcher.current?.focus());
  }
  function changed() { requestId.current = ""; setError(""); }
  function pickNeed(id) { if (id !== needId) { setScale(""); changed(); } setNeedId(id); setStep(2); }
  function pickScale(id) { if (id !== scale) changed(); setScale(id); setStep(3); }

  async function submit(event) {
    event.preventDefault();
    if (sending || (giftBox && !validGiftQuantity(giftQuantity))) return;
    if (!consent) { setError("consent_required"); return; }
    setSending(true); setError("");
    try {
      if (!requestId.current) requestId.current = crypto.randomUUID();
      const response = await fetch("/api/quick-enquiries", {
        signal: giftBox && typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(20000) : undefined,
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: requestId.current, need: needId,
          ...(giftBox ? { giftBox: giftBox.id, giftSet: giftSet.id, giftTea: giftTea.id, giftQuantity, giftNote: note } : { scale }),
          name: form.name, phone: form.phone,
          website: form.website, consent: true, page: pathname }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.ok === true && result.requestId === requestId.current) {
        setSaved({ reference: result.reference });
      } else {
        setError(t.errors[result.error] ? result.error : "unavailable");
      }
    } catch { setError("unavailable"); }
    finally { setSending(false); }
  }

  const progress = (step - firstStep + 1) / (4 - firstStep);
  return (
    <>
      {giftBox ? (
        <button ref={launcher} type="button" className={buttonClass} disabled={!validGiftQuantity(giftQuantity)} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
          {lang === "vi" ? "Hỏi giá hộp quà" : "Request a quote"} <ArrowRight size={18} aria-hidden="true"/>
        </button>
      ) : !open && (
        <button ref={launcher} type="button" className={styles.launcher} onClick={() => setOpen(true)} aria-haspopup="dialog">
          <MessageCircle aria-hidden="true" /><span>{t.launcher}</span>
        </button>
      )}
      {open && (
        <Panel ref={dialog} className={giftBox ? styles.giftDialog : styles.panel} role="dialog"
          aria-modal={Boolean(giftBox)} onCancel={giftBox ? event => { event.preventDefault(); close(); } : undefined} aria-labelledby="quick-enquiry-title" lang={lang}>
          <header className={styles.head}>
            {step > firstStep && !saved ? (
              <button type="button" className={styles.icon} onClick={() => setStep(step - 1)} aria-label={t.back}><ArrowLeft aria-hidden="true" /></button>
            ) : <span className={styles.iconSpacer} />}
            <div>
              <strong id="quick-enquiry-title">{giftBox ? (vi ? "Báo giá hộp quà" : "Gift box quote") : t.title}</strong>
              {!giftBox && <small>{saved ? t.doneTitle : t.step(step)}</small>}
            </div>
            <button type="button" className={styles.icon} disabled={Boolean(giftBox && sending)} onClick={close} aria-label={t.close}><X aria-hidden="true" /></button>
          </header>
          {giftBox ? <div className={styles.summary}>
            <img src={`/gifts/${giftBox.id}.webp`} alt=""/>
            <div>
              <strong>{giftBox.name[lang]} × {giftQuantity}</strong>
              <span>{vi ? "Mỗi hộp" : "Per box"} · {giftSet.pack[lang]}</span>
              <span>{giftTea.name[lang]} · {teaRate(giftTea, lang)}</span>
              <span>{vi ? "Vỏ" : "Box"} · {giftEstimate.shell}</span>
              <span>{vi ? "Trà mỗi hộp" : "Tea per box"} · {giftEstimate.teaCost}</span>
              <span>{vi ? "Tổng dự kiến" : "Estimated total"} · {giftEstimate.total}</span>
            </div>
          </div> : <div className={styles.progress} aria-hidden="true"><span style={{ width: `${progress * 100}%` }} /></div>}

          {saved ? (
            <div className={styles.body} aria-live="polite">
              <p className={styles.done}><Check aria-hidden="true" />{t.doneTitle}</p>
              <p className={styles.muted}>{t.doneBody} <b>{saved.reference}</b></p>
              <a className={styles.primary} href={`https://zalo.me/${QUICK_ENQUIRY_ZALO}`} target="_blank" rel="noopener noreferrer">{t.zaloNow}</a>
            </div>
          ) : step === 1 ? (
            <fieldset className={styles.body} aria-labelledby="quick-enquiry-q">
              <p id="quick-enquiry-q" className={styles.question}>{t.q1}</p>
              {QUICK_ENQUIRY_NEEDS.map((item) => (
                <button key={item.id} type="button" className={styles.choice} aria-pressed={needId === item.id} onClick={() => pickNeed(item.id)}>
                  <b>{item[lang]}</b><small>{item.hint[lang]}</small>
                </button>
              ))}
            </fieldset>
          ) : step === 2 && need ? (
            <fieldset className={styles.body} aria-labelledby="quick-enquiry-q">
              <p id="quick-enquiry-q" className={styles.question}>{need.question[lang]}</p>
              {need.scales.map((item) => (
                <button key={item.id} type="button" className={styles.choice} aria-pressed={scale === item.id} onClick={() => pickScale(item.id)}>
                  <b>{item[lang]}</b>
                </button>
              ))}
            </fieldset>
          ) : (
            <form className={styles.body} onSubmit={submit} noValidate>
              {giftBox ? <p className={styles.muted}>{vi ? "Nhà sẽ gửi báo giá gồm trà, hộp và phí giao qua Zalo. Bạn chưa cần thanh toán." : "We’ll send a quote for tea, packaging and delivery on Zalo. No payment is due now."}</p>
                : <p className={styles.question}>{t.q3}</p>}
              <label className={styles.field}><span>{t.name}</span>
                <input name="name" autoComplete="name" maxLength={80} required value={form.name} disabled={sending}
                  onChange={(e) => { setForm({ ...form, name: e.target.value }); changed(); }} />
              </label>
              <label className={styles.field}><span>{t.phone}</span>
                <input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={40} required value={form.phone} disabled={sending}
                  aria-invalid={error === "invalid_contact"} aria-describedby="quick-enquiry-phone-hint"
                  onChange={(e) => { setForm({ ...form, phone: e.target.value }); changed(); }} />
                <small id="quick-enquiry-phone-hint">{t.phoneHint}</small>
              </label>
              {giftBox && <label className={styles.field}>
                <span>{vi ? "Ghi chú (tuỳ chọn)" : "Note (optional)"}</span>
                <textarea rows={2} value={note} maxLength={GIFT_NOTE_LIMIT} disabled={sending}
                  placeholder={vi ? "Ngân sách, nơi và ngày cần nhận quà…" : "Budget, delivery area and preferred date…"}
                  onChange={event => { setNote(event.target.value); changed(); }}/>
              </label>}
              <input className={styles.trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })} />
              <label className={styles.consent}>
                <input type="checkbox" checked={consent} disabled={sending} onChange={(e) => { setConsent(e.target.checked); changed(); }} />
                <span>{t.consent}</span>
              </label>
              {error && <p className={styles.error} role="alert">{t.errors[error]}</p>}
              <button type="submit" className={styles.primary} disabled={sending || !form.name.trim() || !form.phone.trim()}>
                {sending ? t.sending : t.send}
              </button>
              <a className={styles.secondary} href={`https://zalo.me/${QUICK_ENQUIRY_ZALO}`} target="_blank" rel="noopener noreferrer">{t.zaloNow}</a>
            </form>
          )}
        </Panel>
      )}
    </>
  );
}
