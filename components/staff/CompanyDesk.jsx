"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check, CheckCircle2, ChevronRight, Circle, FileText, Paperclip, Plus, X } from "lucide-react";
import { buildCompanyDesk, deadlineOptions, deskHeadline, paperState, PAPER_GROUPS, PAPER_STATUS, SETUP_PHASES } from "@/lib/company-desk";
import { loadCompanyDesk } from "@/lib/company-desk-data";
import ScreenBar from "./ScreenBar";
import { useDialogFocus } from "./useDialogFocus";
import styles from "./CompanyDesk.module.css";

const BUCKET = "company-papers";
const FILE_TYPES = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const TABS = [["home", "Tổng quan"], ["papers", "Giấy tờ"], ["month", "Khóa sổ tháng"], ["setup", "Công ty mới"]];
const STATE_LABEL = { ...PAPER_STATUS, expired: "Hết hạn", expiring: "Sắp hết hạn" };
const dateLabel = key => key ? new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric", year: "numeric" }).format(new Date(`${key}T12:00:00Z`)) : "";
const PAPER_FIELDS = ["title", "grp", "entity", "status", "reference_no", "issuer", "issued_on", "expires_on", "lead_days", "kept_at", "owner_name", "next_action", "next_on", "note"];
const paperDraft = paper => ({
  grp: "other", entity: "", reference_no: "", issuer: "", kept_at: "", owner_name: "", next_action: "", note: "", title: "",
  ...paper, status: paper?.status || "unknown", lead_days: paper?.lead_days ?? 60,
  issued_on: paper?.issued_on || "", expires_on: paper?.expires_on || "", next_on: paper?.next_on || "", files: paper?.files || [],
});

function PaperEditor({ supabase, userId, paper, onClose, onSaved }) {
  const [draft, setDraft] = useState(() => paperDraft(paper));
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef(null);
  const close = () => { if (!busy) onClose(); };
  useDialogFocus(dialog, true, close);
  const set = (key, value) => setDraft(current => ({ ...current, [key]: value }));

  function pick(event) {
    const next = event.target.files?.[0];
    event.target.value = "";
    if (!next) return;
    if (!FILE_TYPES[next.type] || next.size > 15728640) { setError("Chọn PDF hoặc ảnh JPG, PNG, WebP, tối đa 15 MB."); return; }
    setError(""); setFile(next);
    if (draft.status !== "have") set("status", "have");
  }

  async function open(path) {
    // Open before awaiting, or phone browsers block the new tab.
    const tab = window.open("", "_blank");
    const { data, error: failure } = await supabase.storage.from(BUCKET).createSignedUrl(path, 120);
    if (failure || !data?.signedUrl) { tab?.close(); setError("Chưa mở được bản quét. Thử lại."); return; }
    if (tab) { tab.opener = null; tab.location = data.signedUrl; } else window.location.assign(data.signedUrl);
  }

  async function save(event) {
    event.preventDefault();
    if (busy || !draft.title.trim()) return;
    if (draft.issued_on && draft.expires_on && draft.expires_on < draft.issued_on) { setError("Ngày hết hạn đang trước ngày cấp."); return; }
    if (file && draft.files.length >= 12) { setError("Giấy này đã có 12 bản quét. Thêm một giấy tờ mới để lưu tiếp."); return; }
    setBusy(true); setError("");
    try {
      let files = draft.files;
      if (file) {
        const path = `${userId}/${crypto.randomUUID()}.${FILE_TYPES[file.type]}`;
        const upload = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
        if (upload.error) throw upload.error;
        files = [{ path, name: file.name.slice(0, 160), at: new Date().toISOString() }, ...files];
        // Keep the upload if the row save below fails, so a retry does not send it twice.
        setFile(null); set("files", files);
      }
      const row = Object.fromEntries(PAPER_FIELDS.map(key => [key, draft[key]]));
      for (const key of ["issued_on", "expires_on", "next_on"]) row[key] = row[key] || null;
      row.title = row.title.trim(); row.lead_days = Math.min(365, Math.max(0, Number(row.lead_days) || 0)); row.files = files;
      const result = paper?.id
        ? await supabase.from("company_papers").update(row).eq("id", paper.id).eq("version", paper.version).select("id")
        : await supabase.from("company_papers").insert({ ...row, seed_key: paper?.seed_key || null }).select("id");
      if (result.error) throw result.error;
      if (!result.data?.length) throw new Error("conflict");
      await onSaved();
    } catch (failure) {
      setError(failure.message === "conflict" || failure.code === "23505"
        ? "Giấy này vừa được sửa ở nơi khác. Đóng lại, làm mới rồi sửa tiếp."
        : "Chưa lưu được. Nội dung vẫn còn ở đây; kiểm tra mạng rồi thử lại.");
      setBusy(false);
    }
  }

  return <div className={styles.backdrop} onMouseDown={event => { if (event.target === event.currentTarget) close(); }}>
    <form ref={dialog} className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="paper-title" onSubmit={save}>
      <header><div><h2 id="paper-title">{draft.title || "Thêm giấy tờ"}</h2>{paper?.hint && <p>{paper.hint}</p>}</div>
        <button type="button" className={styles.icon} onClick={close} disabled={busy} aria-label="Đóng"><X/></button></header>
      <fieldset disabled={busy}>
        <div className={styles.segment} role="group" aria-label="Tình trạng">
          {Object.entries(PAPER_STATUS).map(([key, label]) => <button key={key} type="button" aria-pressed={draft.status === key} onClick={() => set("status", key)}>{label}</button>)}
        </div>
        {!paper?.seed_key && <div className={styles.pair}>
          <label>Tên giấy tờ<input required maxLength={180} value={draft.title} onChange={event => set("title", event.target.value)}/></label>
          <label>Nhóm<select value={draft.grp} onChange={event => set("grp", event.target.value)}>{Object.entries(PAPER_GROUPS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        </div>}
        {draft.status !== "na" && <>
          <div className={styles.files}>
            <label className={styles.upload}><Paperclip aria-hidden="true"/>{file ? file.name : "Chụp hoặc chọn bản quét"}<input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={pick}/></label>
            {draft.files.map((item, index) => <button key={item.path} type="button" onClick={() => open(item.path)}><FileText aria-hidden="true"/>{index === 0 ? "Bản mới nhất" : "Bản cũ"} · {item.name}</button>)}
          </div>
          {draft.status === "have" ? <div className={styles.pair}>
            <label>Ngày hết hạn<input type="date" value={draft.expires_on} onChange={event => set("expires_on", event.target.value)}/><small>Để trống nếu không có hạn</small></label>
            <label>Nhắc trước (ngày)<input type="number" inputMode="numeric" min={0} max={365} value={draft.lead_days} onChange={event => set("lead_days", event.target.value)}/><small>Nhắc qua Telegram</small></label>
          </div> : <div className={styles.pair}>
            <label>Bước tiếp theo<input maxLength={300} value={draft.next_action} onChange={event => set("next_action", event.target.value)} placeholder="Ví dụ: hỏi kế toán"/></label>
            <label>Ngày làm<input type="date" value={draft.next_on} onChange={event => set("next_on", event.target.value)}/></label>
          </div>}
          <label>Bản gốc đang ở đâu<input maxLength={240} value={draft.kept_at} onChange={event => set("kept_at", event.target.value)} placeholder="Ví dụ: tủ hồ sơ Sóc Sơn"/></label>
          <details className={styles.more}><summary>Thêm chi tiết</summary>
            <div className={styles.pair}>
              <label>Đứng tên công ty nào<input maxLength={120} value={draft.entity} onChange={event => set("entity", event.target.value)}/></label>
              <label>Người giữ việc<input maxLength={120} value={draft.owner_name} onChange={event => set("owner_name", event.target.value)}/></label>
              <label>Số giấy tờ<input maxLength={120} value={draft.reference_no} onChange={event => set("reference_no", event.target.value)}/></label>
              <label>Nơi cấp<input maxLength={180} value={draft.issuer} onChange={event => set("issuer", event.target.value)}/></label>
              <label>Ngày cấp<input type="date" value={draft.issued_on} onChange={event => set("issued_on", event.target.value)}/></label>
            </div>
            <label>Ghi chú<textarea rows={3} maxLength={3000} value={draft.note} onChange={event => set("note", event.target.value)}/></label>
          </details>
        </>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </fieldset>
      <footer><button type="submit" className={styles.primary} disabled={busy || !draft.title.trim()}>{busy ? "Đang lưu…" : "Lưu giấy tờ"}</button></footer>
    </form>
  </div>;
}

export default function CompanyDesk({ supabase, userId }) {
  const router = useRouter();
  const requested = useSearchParams().get("tab");
  const tab = TABS.some(([id]) => id === requested) ? requested : "home";
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await loadCompanyDesk(supabase)); setError(""); }
    catch { setError("Chưa tải được sổ công ty. Kiểm tra mạng rồi làm mới."); }
    finally { setLoading(false); }
  }, [supabase]);
  useEffect(() => { load(); }, [load]);

  const desk = useMemo(() => data && buildCompanyDesk(data), [data]);
  const go = id => router.replace(id === "home" ? "/admin/company" : `/admin/company?tab=${id}`, { scroll: false });

  async function act(id, run) {
    if (busy) return;
    setBusy(id); setError("");
    try {
      const result = await run();
      if (result?.error) throw result.error;
      await load();
    } catch { setError("Chưa lưu được. Thử lại."); }
    finally { setBusy(""); }
  }
  const saveObligation = (item, changes) => supabase.rpc("save_government_obligation", {
    p_id: item.id, p_title: item.title, p_authority: item.authority, p_category: item.category, p_notes: item.notes,
    p_source_url: item.source_url, p_first_due_on: changes.first_due_on ?? item.first_due_on, p_repeat_months: changes.repeat_months ?? item.repeat_months,
    p_due_rule: changes.due_rule ?? item.due_rule, p_deadline_confirmed: changes.deadline_confirmed ?? item.deadline_confirmed,
    p_notify_telegram: true, p_active: changes.active ?? item.active, p_expected_version: item.version,
  });
  const finishPlan = id => supabase.from("dashboard_plans").update({ status: "done", completed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", id);
  const tick = (scope, key, status) => supabase.from("company_checks").upsert({ scope, key, status, updated_by: userId }, { onConflict: "scope,key" });
  const openItem = item => item.tab ? go(item.tab) : item.paperKey && setEditing(desk.papers.find(paper => (paper.id || paper.seed_key) === item.paperKey));

  const row = (item, level) => <li key={item.id} data-level={level}>
    <div><b>{item.title}</b><small>{item.detail}</small></div>
    {item.planId
      ? <button type="button" disabled={Boolean(busy)} onClick={() => act(item.id, () => finishPlan(item.planId))}><Check aria-hidden="true"/>{busy === item.id ? "Đang lưu…" : "Đã nộp"}</button>
      : <button type="button" onClick={() => openItem(item)}>Mở<ChevronRight aria-hidden="true"/></button>}
  </li>;

  const papers = desk?.papers.filter(paper => {
    const state = paperState(paper, data.today);
    return filter === "all" || (filter === "todo" ? !["have", "na"].includes(state) : state === "have");
  }) || [];

  return <main className={styles.page}>
    <ScreenBar area="Công ty & giấy tờ" title="Sổ công ty" onRefresh={load} loading={loading}/>
    <nav className={styles.tabs} aria-label="Sổ công ty">{TABS.map(([id, label]) => <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => go(id)}>{label}</button>)}</nav>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {!desk ? loading && <div className={styles.skeleton} role="status" aria-label="Đang tải sổ công ty"><i/><i/><i/></div> : <div className={styles.body}>

      {tab === "home" && <>
        <header className={styles.verdict} data-verdict={desk.verdict}>
          <h1>{deskHeadline(desk)}</h1>
          <p>{desk.verdict === "act" ? (desk.unarmed.length || desk.unknown ? "Làm các việc này trước, rồi bật nhắc hạn và kiểm giấy tờ." : "Làm xong danh sách này là ổn. Các việc khác có thể chờ.")
            : desk.verdict === "unsure" ? [desk.unarmed.length && `${desk.unarmed.length} hạn nhà nước chưa bật nhắc`, desk.unknown && `${desk.unknown} giấy tờ chưa kiểm`].filter(Boolean).join(" · ")
            : "Không có gì đến hạn. Khi có, việc sẽ tự hiện ở đây."}</p>
        </header>

        {desk.now.length > 0 && <section><h2>Làm ngay</h2><ul className={styles.rows}>{desk.now.map(item => row(item, "now"))}</ul></section>}

        {desk.unarmed.length > 0 && <section><h2>Bật nhắc hạn nhà nước</h2>
          <p className={styles.lead}>Chọn đúng cách công ty đang khai. Chưa chắc thì hỏi kế toán trước. Hạn rơi vào ngày nghỉ được lùi sang ngày làm việc kế tiếp, nhưng app vẫn nhắc theo ngày gốc cho an toàn.</p>
          <ul className={styles.rows}>{desk.unarmed.map(item => <li key={item.id} className={styles.arm}>
            <div><b>{item.title}</b></div>
            <div className={styles.choices}>
              {deadlineOptions(item.category, data.today).map(option => <button key={option.id} type="button" disabled={Boolean(busy)}
                onClick={() => act(item.id, () => saveObligation(item, { first_due_on: option.first_due_on, repeat_months: option.repeat_months, due_rule: option.due_rule, deadline_confirmed: true }))}>
                {option.label}<small>hạn gần nhất {dateLabel(option.first_due_on)}</small></button>)}
              <button type="button" className={styles.quiet} disabled={Boolean(busy)} onClick={() => act(item.id, () => saveObligation(item, { active: false }))}>Không áp dụng</button>
            </div></li>)}</ul></section>}

        {desk.soon.length > 0 && <section><h2>Sắp tới</h2><ul className={styles.rows}>{desk.soon.map(item => row(item, "soon"))}</ul></section>}

        <section className={styles.cards} aria-label="Ba phần còn lại">
          <button type="button" onClick={() => go("papers")}><span>Giấy tờ</span><b>{desk.papers.length - desk.unknown}/{desk.papers.length} đã kiểm</b><small>{desk.missing ? `${desk.missing} giấy còn thiếu` : "Mỗi ngày kiểm hai giấy là đủ"}</small><ArrowRight aria-hidden="true"/></button>
          <button type="button" onClick={() => go("month")}><span>Khóa sổ tháng {Number(desk.month.month.slice(5))}</span><b>{desk.month.done}/{desk.month.total} xong</b><small>{desk.month.items.find(item => !item.done)?.title || "Đã khóa sổ"}</small><ArrowRight aria-hidden="true"/></button>
          <button type="button" onClick={() => go("setup")}><span>Công ty mới</span><b>{desk.setup.done}/{desk.setup.steps.length} bước</b><small>{desk.setup.next ? `Tiếp: ${desk.setup.next.title}` : "Đã hoàn tất"}</small><ArrowRight aria-hidden="true"/></button>
        </section>
      </>}

      {tab === "papers" && <>
        <header className={styles.head}><div><h1>Giấy tờ công ty</h1><p>Chụp một bản, ghi ngày hết hạn. App nhắc trước khi cần gia hạn.</p></div>
          <button type="button" className={styles.primary} onClick={() => setEditing({})}><Plus aria-hidden="true"/>Thêm giấy tờ</button></header>
        <div className={styles.segment} role="group" aria-label="Lọc giấy tờ">{[["all", "Tất cả"], ["todo", "Cần làm"], ["have", "Đã có"]].map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</div>
        {Object.entries(PAPER_GROUPS).map(([group, label]) => {
          const list = papers.filter(paper => paper.grp === group);
          return list.length > 0 && <section key={group}><h2>{label}</h2><ul className={styles.papers}>{list.map(paper => {
            const state = paperState(paper, data.today);
            return <li key={paper.id || paper.seed_key}><button type="button" onClick={() => setEditing(paper)}>
              <span><b>{paper.title}</b><small>{state === "unknown" ? paper.hint : [paper.entity, paper.expires_on && paper.status === "have" && `Hạn ${dateLabel(paper.expires_on)}`, paper.status !== "have" && paper.next_action, paper.kept_at, paper.files?.length > 0 && "Có bản quét"].filter(Boolean).join(" · ") || paper.hint}</small></span>
              <em data-state={state}>{STATE_LABEL[state]}</em></button></li>;
          })}</ul></section>;
        })}
        {!papers.length && <p className={styles.empty}>{filter === "have" ? "Chưa có giấy tờ nào được đánh dấu đã có." : "Không còn giấy tờ cần làm."}</p>}
        <p className={styles.lead}>Cần soạn hợp đồng, bảo mật hoặc biên bản? <Link href="/admin/documents">Mở Tài liệu công ty</Link></p>
      </>}

      {tab === "month" && <>
        <header className={styles.head}><div><h1>Khóa sổ tháng {Number(desk.month.month.slice(5))}/{desk.month.month.slice(0, 4)}</h1><p>Một lần mỗi tháng, trước ngày 10. Xong là tháng đó không phải nghĩ lại.</p></div><strong>{desk.month.done}/{desk.month.total}</strong></header>
        <ul className={styles.checks}>{desk.month.items.map(item => <li key={item.key} data-done={item.done}>
          <button type="button" disabled={item.locked || Boolean(busy)} aria-pressed={item.done} aria-label={`${item.done ? "Bỏ đánh dấu" : "Đánh dấu xong"}: ${item.title}`}
            onClick={() => act(item.key, () => tick(`month:${desk.month.month}`, item.key, item.done ? "todo" : "done"))}>{item.done ? <CheckCircle2/> : <Circle/>}</button>
          <div><b>{item.title}</b>{(item.detail || item.locked) && <small>{item.detail || "App tự kiểm"}</small>}</div>
          <Link href={item.href}>Mở<ChevronRight aria-hidden="true"/></Link></li>)}</ul>
      </>}

      {tab === "setup" && <>
        <header className={styles.head}><div><h1>Dựng công ty mới</h1><p>Làm theo thứ tự. Danh sách soạn tháng 1/2027 để chuẩn bị, không thay luật sư hay kế toán.</p></div><strong>{desk.setup.done}/{desk.setup.steps.length}</strong></header>
        {Object.entries(SETUP_PHASES).map(([phase, label]) => <section key={phase}><h2>{label}</h2><ul className={styles.checks}>{desk.setup.steps.filter(step => step.phase === phase).map(step => {
          const done = ["done", "na"].includes(step.status);
          return <li key={step.key} data-done={done} data-next={desk.setup.next?.key === step.key}>
            <button type="button" disabled={Boolean(busy)} aria-pressed={done} aria-label={`${done ? "Bỏ đánh dấu" : "Đánh dấu xong"}: ${step.title}`}
              onClick={() => act(step.key, () => tick("setup", step.key, done ? "todo" : "done"))}>{done ? <CheckCircle2/> : <Circle/>}</button>
            <div><b>{step.title}</b><small>{step.status === "na" ? "Không cần" : step.hint}</small></div>
            {!done && <button type="button" className={styles.skip} disabled={Boolean(busy)} onClick={() => act(step.key, () => tick("setup", step.key, "na"))}>Không cần</button>}
          </li>;
        })}</ul></section>)}
      </>}
    </div>}
    {editing && <PaperEditor key={editing.id || editing.seed_key || "new"} supabase={supabase} userId={userId} paper={editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await load(); }}/>}
  </main>;
}
