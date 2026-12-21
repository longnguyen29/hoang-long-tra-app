"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Check, HandCoins, X } from "lucide-react";
import FormattedNumberInput from "@/components/FormattedNumberInput";
import ScreenBar from "./ScreenBar";
import styles from "./ExpenseInbox.module.css";

const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")} ₫`;
const shortDate = (value) => value ? new Intl.DateTimeFormat("vi-VN").format(new Date(`${value}T00:00:00`)) : "—";
const isoDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const DIRECTIONS = { they_owe_us: "Họ nợ mình", we_owe_them: "Mình nợ họ" };
const CHANNELS = { "": "—", zalo: "Zalo", phone: "Điện thoại", sms: "SMS", other: "Khác" };
const emptyDraft = () => ({
  name: "", role: "", direction: "they_owe_us", amount: "", channel: "zalo", contact: "",
  method: "Khấu trừ vào lần giao tiếp theo", incurredOn: isoDate(), note: "",
});

export default function WorkDebts({ supabase }) {
  const [debts, setDebts] = useState([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const { data, error: loadError } = await supabase.from("work_debts").select("*")
      .order("created_at", { ascending: false }).limit(200);
    if (loadError) setError("Chưa tải được sổ nợ. Kiểm tra migration work_debts.");
    else setDebts(data || []);
    setLoading(false);
  }, [supabase]);
  useEffect(() => { load(); }, [load]);

  const open = debts.filter((d) => d.status === "open" || d.status === "partial");
  const done = debts.filter((d) => d.status === "settled" || d.status === "void");
  const remaining = (d) => Math.max(0, Number(d.amount) - Number(d.settled_amount));
  const theyOwe = open.filter((d) => d.direction === "they_owe_us").reduce((s, d) => s + remaining(d), 0);
  const weOwe = open.filter((d) => d.direction === "we_owe_them").reduce((s, d) => s + remaining(d), 0);
  const set = (key) => (event) => setDraft({ ...draft, [key]: event.target.value });

  const save = async (event) => {
    event.preventDefault();
    if (!draft.name.trim() || Number(draft.amount) <= 0) return;
    setSaving(true); setError("");
    const { error: saveError } = await supabase.from("work_debts").insert({
      counterparty_name: draft.name.trim(), counterparty_role: draft.role.trim(),
      direction: draft.direction, amount: Number(draft.amount),
      contact_channel: draft.channel, contact_value: draft.contact.trim(),
      settlement_method: draft.method.trim(), incurred_on: draft.incurredOn, note: draft.note.trim(),
    });
    setSaving(false);
    if (saveError) { setError("Chưa lưu được khoản nợ. Cần tên và số tiền lớn hơn 0."); return; }
    setDraft(emptyDraft()); await load();
  };

  const close = async (debt, status) => {
    if (status === "void" && !window.confirm(`Hủy khoản nợ ${money(debt.amount)} của ${debt.counterparty_name}?`)) return;
    setSaving(true); setError("");
    const { error: updateError } = await supabase.from("work_debts").update({
      status, settled_amount: status === "settled" ? debt.amount : debt.settled_amount,
      settled_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    }).eq("id", debt.id);
    setSaving(false);
    if (updateError) setError("Chưa cập nhật được khoản nợ.");
    else await load();
  };

  return <main className={styles.page} data-no-translate>
    <ScreenBar area="Tài chính" title="Sổ nợ công việc" onRefresh={load} loading={loading}/>
    <section className={styles.intro}><div><p>Shipper, thợ, nhà cung cấp</p><h1>Khoản nợ nhỏ cũng phải có sổ.</h1><span>Ghi ai nợ ai, bao nhiêu và trừ vào đâu. Đánh dấu khi đã trừ xong.</span></div></section>
    {error && <p className={styles.error}><AlertTriangle/>{error}<button onClick={() => setError("")} aria-label="Đóng">×</button></p>}

    <section className={styles.captureArea}>
      <form className={styles.capture} onSubmit={save}><header><HandCoins/><div><p>Khoản nợ mới</p><h2>Ai nợ, bao nhiêu?</h2></div></header>
        <label className={styles.amount}><span>Số tiền</span><FormattedNumberInput required min="1" step="1000" value={draft.amount} onChange={set("amount")} placeholder="50.000"/><small>VNĐ</small></label>
        <label><span>Người / đơn vị</span><input required maxLength={120} value={draft.name} onChange={set("name")} placeholder="Ví dụ: anh Kiều Bình"/></label>
        <label><span>Chiều nợ</span><select value={draft.direction} onChange={set("direction")}>{Object.entries(DIRECTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label><span>Cách xử lý</span><input value={draft.method} onChange={set("method")}/></label>
        <details><summary>Liên hệ và ghi chú</summary><div className={styles.detailsGrid}>
          <label><span>Vai trò</span><input value={draft.role} onChange={set("role")} placeholder="shipper, thợ, nhà cung cấp…"/></label>
          <label><span>Ngày phát sinh</span><input type="date" value={draft.incurredOn} onChange={set("incurredOn")}/></label>
          <label><span>Kênh liên hệ</span><select value={draft.channel} onChange={set("channel")}>{Object.entries(CHANNELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label><span>Số / tài khoản</span><input value={draft.contact} onChange={set("contact")} placeholder="Không bắt buộc"/></label>
          <label className={styles.full}><span>Ghi chú</span><textarea value={draft.note} onChange={set("note")}/></label>
        </div></details>
        <button disabled={saving || !draft.name.trim() || Number(draft.amount) <= 0}>{saving ? "Đang lưu…" : "Ghi vào sổ nợ"}</button>
      </form>
      <aside className={styles.summary}>
        <article><ArrowDownLeft/><span>Người khác nợ mình</span><b>{money(theyOwe)}</b><small>{open.filter((d) => d.direction === "they_owe_us").length} khoản đang mở</small></article>
        <article><ArrowUpRight/><span>Mình nợ người khác</span><b>{money(weOwe)}</b><small>{open.filter((d) => d.direction === "we_owe_them").length} khoản đang mở</small></article>
      </aside>
    </section>

    <section className={styles.ledger}><header><div><p>Đang mở</p><h2>Nhớ trừ ở lần gặp tới.</h2></div><span>{open.length} khoản</span></header>
      {loading ? <div className={styles.loading}><i/><i/><i/></div> : open.length ? <div className={styles.rows}>{open.map((d) => <article key={d.id}>
        <div className={styles.date}><span>{shortDate(d.incurred_on)}</span><small>{DIRECTIONS[d.direction]}</small></div>
        <div className={styles.description}><b>{d.counterparty_name}{d.counterparty_role ? ` · ${d.counterparty_role}` : ""}</b><small>{[d.settlement_method, d.contact_channel && `${CHANNELS[d.contact_channel]}${d.contact_value ? ` ${d.contact_value}` : ""}`, d.note].filter(Boolean).join(" · ")}</small></div>
        <strong>{money(remaining(d))}</strong>
        <span style={{ display: "flex", gap: 6 }}>
          <button disabled={saving} onClick={() => close(d, "settled")}><Check/>Đã trừ</button>
          <button disabled={saving} onClick={() => close(d, "void")} aria-label="Hủy khoản nợ"><X/></button>
        </span>
      </article>)}</div> : <div className={styles.empty}><Check/><div><h3>Không còn khoản nợ nào.</h3><p>Mọi khoản đã được trừ hoặc thanh toán.</p></div></div>}
    </section>

    {done.length > 0 && <section className={styles.history}><header><div><p>Đã xong</p><h2>Lịch sử khoản nợ</h2></div></header><div>{done.slice(0, 20).map((d) => <article key={d.id}><Check/><span><b>{d.counterparty_name}</b><small>{d.status === "void" ? "Đã hủy" : "Đã trừ"} · {DIRECTIONS[d.direction]} · {shortDate(d.incurred_on)}</small></span><strong>{money(d.amount)}</strong></article>)}</div></section>}
  </main>;
}
