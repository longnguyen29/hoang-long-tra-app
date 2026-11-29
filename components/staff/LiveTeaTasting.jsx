"use client";

import { useEffect, useState } from "react";
import { Check, Plus } from "lucide-react";
import { addInfusion, INFUSION_FIELDS, MAX_INFUSIONS, newTasting, readTasting, sensorySelection, tastingKey, writeTasting } from "@/lib/tea-tasting";
import { tastingRequest, TastingList } from "./TastingSheets";
import styles from "./TeaTasting.module.css";

const TEA_NAMES = ["Hồng Trà Shan Mật", "Hồng Trà Shan Khói", "Lục Trà Shan Mộc", "Lục Trà Lài", "Lục Trà Sen", "Lục Trà Hoa Ngọc Lan", "Phổ Nhĩ Sống", "Phổ Nhĩ Chín"];
const STEEP_SECONDS = ["5", "10", "15", "20", "30", "45", "60", "90", "120", "180"];

function PresetField({ label, options, value, onChange, numeric, disabled }) {
  const [custom, setCustom] = useState(false);
  const isCustom = custom || Boolean(value && !options.includes(value));
  return <div className={styles.preset}>
    <label>{label}<select disabled={disabled} value={isCustom ? "other" : value} onChange={event => {
      const choice = event.target.value;
      setCustom(choice === "other");
      onChange(choice === "other" ? "" : choice);
    }}>
      <option value="">Chọn…</option>
      {options.map(choice => <option key={choice} value={choice}>{choice}</option>)}
      <option value="other">Khác…</option>
    </select></label>
    {isCustom && <label>{label} khác<input disabled={disabled} inputMode={numeric ? "numeric" : "text"}
      maxLength={numeric ? 5 : 160} value={value} onChange={e => onChange(e.target.value)}/></label>}
  </div>;
}

function SensoryField({ field, value, onChange }) {
  const selection = sensorySelection(value, field.options);
  function toggle(choice) {
    onChange(current => {
      const selected = current.selected.includes(choice)
        ? current.selected.filter(item => item !== choice)
        : [...current.selected, choice];
      return { ...current, selected };
    });
  }
  return <fieldset className={styles.profile}><legend>{field.label}</legend>
    <div className={styles.choices}>{field.options.map(choice => {
      const selected = selection.selected.includes(choice);
      return <button key={choice} type="button" aria-pressed={selected} onClick={() => toggle(choice)}>
        {selected && <Check size={15} aria-hidden="true"/>}{choice}
      </button>;
    })}
      <button type="button" aria-pressed={selection.other !== null} onClick={() => onChange(current => ({
        ...current, other: current.other === null ? "" : null,
      }))}>{selection.other !== null && <Check size={15} aria-hidden="true"/>}Khác</button>
    </div>
    {selection.other !== null && <label>{field.label} khác<input maxLength={600} value={selection.other}
      onChange={event => { const other = event.target.value; onChange(current => ({ ...current, other })); }}/></label>}
  </fieldset>;
}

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
  function changeProfile(id, field, update) {
    edit(current => ({ ...current, infusions: current.infusions.map(row => row.id === id
      ? { ...row, [field.key]: update(sensorySelection(row[field.key], field.options)) } : row) }));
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
      <PresetField key={draft.id} label="Tên trà / mã mẫu" options={TEA_NAMES} disabled={draft.sealed} value={draft.tea}
        onChange={tea => edit(current => ({ ...current, tea }))}/>
      <div className={styles.rounds} role="group" aria-label="Chọn lượt nước">{draft.infusions.map((row, i) => <button key={row.id} type="button" aria-pressed={row.id === active.id} onClick={() => setRowId(row.id)}>Nước {i + 1}</button>)}</div>
      {active && <fieldset disabled={draft.sealed} className={styles.grid}>
        <legend>Nước {draft.infusions.indexOf(active) + 1} · {new Date(active.at).toLocaleTimeString("vi-VN", {hour:"2-digit",minute:"2-digit"})}</legend>
        <PresetField key={active.id} label="Thời gian hãm (giây)" options={STEEP_SECONDS} numeric value={active.seconds}
          onChange={value => changeRow(active.id, "seconds", value)}/>
        <small>Chạm để chọn nhiều mục. Chạm lại để bỏ chọn.</small>
        {INFUSION_FIELDS.map(field => <SensoryField key={field.key} field={field} value={active[field.key]}
          onChange={update => changeProfile(active.id, field, update)}/>)}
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
