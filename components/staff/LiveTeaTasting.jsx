"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { addInfusion, INFUSION_FIELDS, MAX_INFUSIONS, newTasting, readTasting, tastingKey, writeTasting } from "@/lib/tea-tasting";
import { tastingRequest, TastingList } from "./TastingSheets";
import styles from "./TeaTasting.module.css";

export default function LiveTeaTasting({ userId, reviewer }) {
  const key = tastingKey(userId);
  const [draft, setDraft] = useState(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [rowId, setRowId] = useState(null);
  const [list, setList] = useState(null);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    function load() {
      try {
        const saved = readTasting(window.localStorage, key);
        setDraft(saved); setReady(true);
      } catch { setReady(false); setError("Không đọc được bản nháp. Kiểm tra bộ nhớ của trình duyệt rồi mở lại trang."); }
    }
    function sync(event) { if (event.key === key || event.key === null) load(); }
    load();
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", load);
    return () => { window.removeEventListener("storage", sync); window.removeEventListener("pageshow", load); };
  }, [key]);

  function persist(transform, expectedId = draft?.id ?? null) {
    const saved = writeTasting(window.localStorage, key, expectedId, transform);
    setDraft(saved);
    return saved;
  }
  function edit(transform) {
    setError(""); setNotice("");
    try {
      return persist(current => {
        if (current?.sealed) throw new Error("Phiếu đang chờ xác nhận gửi.");
        return transform(current);
      });
    } catch (failure) {
      setError(failure.name === "Error" ? failure.message : "Chưa lưu được thay đổi. Kiểm tra dung lượng và quyền lưu của trình duyệt.");
    }
  }
  function add() {
    const next = edit(current => addInfusion(current || newTasting()));
    if (next) { setRowId(next.infusions.at(-1).id); setOpen(true); setList(null); }
  }
  function changeRow(id, field, value) {
    if (field === "seconds" && !/^\d{0,5}$/.test(value)) return;
    edit(current => ({ ...current, infusions: current.infusions.map(row => row.id === id ? { ...row, [field]: value } : row) }));
  }
  async function submit() {
    if (busy || !draft) return;
    setBusy(true); setError(""); setNotice("");
    let frozen;
    try {
      frozen = persist(current => {
        if (!current.tea.trim()) throw new Error("Điền tên trà trước khi gửi duyệt.");
        return { ...current, sealed: true };
      });
      await tastingRequest("", { ...frozen, action: "submit" }, userId);
      persist(() => null, frozen.id);
      setOpen(false); setRevision(n => n + 1); setNotice("Đã gửi phiếu thử trà để duyệt.");
    } catch (failure) {
      // A transport error is ambiguous. Keep the identical snapshot and ID for retry.
      if (frozen && [400, 403, 409].includes(failure.status)) {
        try { persist(current => ({ ...current, sealed: false }), frozen.id); } catch { /* Another tab may have finished. */ }
      }
      setError(failure.status || !frozen ? failure.message : "Chưa xác nhận được lần gửi. Phiếu vẫn còn trên thiết bị, hãy bấm Gửi lại.");
    } finally { setBusy(false); }
  }
  const active = draft?.infusions.find(row => row.id === rowId) || draft?.infusions.at(-1);
  const len = draft?.infusions.length || 0;
  function toggleList(view) { setList(list === view ? null : view); setOpen(false); }

  return <section className={styles.desk} aria-label="Thử trà trực tiếp">
    <div className={styles.bar}>
      <div><strong>Thử trà trực tiếp</strong>{draft && <small>{draft.tea || "Phiếu đang thử"} · {len} lượt nước</small>}</div>
      <div className={styles.actions}>
        {draft && <button type="button" aria-expanded={open} onClick={() => { setOpen(!open); setList(null); }}>{open ? "Thu gọn" : "Mở phiếu"}</button>}
        <button className={styles.primary} type="button" onClick={add} disabled={!ready || draft?.sealed || len >= MAX_INFUSIONS}><Plus size={16} aria-hidden="true"/> Lượt nước {len + 1}</button>
      </div>
    </div>
    {open && draft && <div className={styles.editor}>
      <label>Tên trà / mã mẫu<input maxLength={160} disabled={draft.sealed} value={draft.tea} placeholder="Ví dụ: Hồng Trà Shan Mật" onChange={e => edit(current => ({ ...current, tea: e.target.value }))}/></label>
      <div className={styles.rounds} role="group" aria-label="Chọn lượt nước">{draft.infusions.map((row, i) => <button key={row.id} type="button" aria-pressed={row.id === active.id} onClick={() => setRowId(row.id)}>Nước {i + 1}</button>)}</div>
      {active && <fieldset disabled={draft.sealed} className={styles.grid}>
        <legend>Nước {draft.infusions.indexOf(active) + 1} · {new Date(active.at).toLocaleTimeString("vi-VN", {hour:"2-digit",minute:"2-digit"})}</legend>
        <label>Thời gian hãm (giây)<input inputMode="numeric" maxLength={5} value={active.seconds} onChange={e => changeRow(active.id, "seconds", e.target.value)}/></label>
        {INFUSION_FIELDS.map(({key: field, label}) => <label key={field}>{label}<input value={active[field]} maxLength={600} onChange={e => changeRow(active.id, field, e.target.value)}/></label>)}
      </fieldset>}
      <label>Nhận xét chung<textarea rows={2} disabled={draft.sealed} maxLength={3000} value={draft.notes} placeholder="Nhận xét về mẫu trà hoặc ý kiến của khách" onChange={e => edit(current => ({ ...current, notes: e.target.value }))}/></label>
      <div className={styles.bar}><small>{draft.sealed ? "Phiếu đang chờ xác nhận gửi" : "Nháp tự lưu trên thiết bị này"}</small>
        <button type="button" disabled={busy} onClick={submit}>{busy ? "Đang gửi…" : draft.sealed ? "Gửi lại" : "Gửi duyệt"}</button>
      </div>
    </div>}
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    <div className={styles.links}>
      <button type="button" aria-expanded={list === "mine"} onClick={() => toggleList("mine")}>Phiếu đã gửi</button>
      {reviewer && <button type="button" aria-expanded={list === "pending"} onClick={() => toggleList("pending")}>Chờ duyệt</button>}
    </div>
    {list && <TastingList key={list + revision} view={list} userId={userId}/>}
  </section>;
}
