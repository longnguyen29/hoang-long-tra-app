"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Plus, Sprout } from "lucide-react";
import FormattedNumberInput from "@/components/FormattedNumberInput";
import { LEAF_REGIONS, leafTotals, monthKey, validateLeafPurchase } from "@/lib/leaf-intake";
import styles from "./LeafIntake.module.css";

const money = value => `${Math.round(Number(value) || 0).toLocaleString("vi-VN")}đ`;
const kg = value => `${(Number(value) || 0).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} kg`;
const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const blank = () => ({ purchased_on: today(), grower_id: "", grower_label: "", region: "", grade: "1 tôm 2 lá", qty_kg: "", price_per_kg: "", paid: false, batch_id: "", notes: "" });

/**
 * Thu mua búp: the first half of the lot ledger.
 * Nông hộ & vùng → phiếu thu mua → lô (tea_batches) → giá lá trên mỗi kg thành phẩm.
 */
export default function LeafIntake({ supabase, role, batches = [] }) {
  const [growers, setGrowers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [yields, setYields] = useState([]);
  const [state, setState] = useState("loading"); // loading | ready | missing | error
  const [month, setMonth] = useState(monthKey(today()));
  const [form, setForm] = useState(null);
  const [growerForm, setGrowerForm] = useState(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const manager = role === "admin" || role === "manager";

  const load = useCallback(async () => {
    const [g, p, y] = await Promise.all([
      supabase.from("leaf_growers").select("*").order("name"),
      supabase.from("leaf_purchases").select("*").order("purchased_on", { ascending: false }).limit(1000),
      supabase.from("leaf_batch_yield").select("*"),
    ]);
    const failure = g.error || p.error || y.error;
    if (failure) { setState(/does not exist|schema cache/i.test(failure.message || "") ? "missing" : "error"); return; }
    setGrowers(g.data || []); setPurchases(p.data || []); setYields((y.data || []).filter(row => Number(row.leaf_kg) > 0));
    setState("ready");
  }, [supabase]);
  useEffect(() => { load(); }, [load]);

  const growerName = useCallback(row => growers.find(g => g.id === row.grower_id)?.name || row.grower_label || "—", [growers]);
  const months = useMemo(() => [...new Set([monthKey(today()), ...purchases.map(p => monthKey(p.purchased_on))])].sort().reverse(), [purchases]);
  const shown = useMemo(() => purchases.filter(p => month === "all" || monthKey(p.purchased_on) === month), [purchases, month]);
  const totals = useMemo(() => leafTotals(shown), [shown]);
  const batchCode = id => batches.find(b => b.id === id)?.code || "";

  async function savePurchase(event) {
    event.preventDefault();
    const { row, error } = validateLeafPurchase(form, growers);
    if (error) { setMessage(error); return; }
    setSaving(true);
    const result = form.id
      ? await supabase.from("leaf_purchases").update(row).eq("id", form.id)
      : await supabase.from("leaf_purchases").insert(row);
    setSaving(false);
    if (result.error) { setMessage("Chưa lưu được phiếu thu mua. Thử lại."); return; }
    setForm(null); setMessage("Đã lưu phiếu thu mua."); load();
  }

  async function saveGrower(event) {
    event.preventDefault();
    const name = growerForm.name.trim();
    if (!name) { setMessage("Nhập tên nông hộ."); return; }
    setSaving(true);
    const { data, error } = await supabase.from("leaf_growers").insert({ name, region: growerForm.region, commune: growerForm.commune.trim(), phone: growerForm.phone.trim() }).select("id").single();
    setSaving(false);
    if (error) { setMessage("Chưa thêm được nông hộ."); return; }
    setGrowerForm(null); await load();
    if (form) setForm(current => ({ ...current, grower_id: data.id, region: current.region || growerForm.region }));
  }

  async function togglePaid(row) {
    const { error } = await supabase.from("leaf_purchases").update({ paid: !row.paid }).eq("id", row.id);
    if (error) setMessage("Chưa cập nhật được trạng thái thanh toán."); else load();
  }

  async function importFactory() {
    setSaving(true);
    const { data, error } = await supabase.rpc("import_factory_leaf_records");
    setSaving(false);
    if (error) { setMessage("Chưa nhập được dữ liệu từ app xưởng."); return; }
    setMessage(`Đã nhập ${data.purchases} phiếu và ${data.growers} nông hộ từ app xưởng (đánh dấu “App xưởng” để rà soát). Dữ liệu cũ vẫn giữ nguyên.`);
    load();
  }

  if (state === "loading") return <section className={styles.panel}><p className={styles.muted}>Đang tải sổ thu mua…</p></section>;
  if (state === "missing") return <section className={styles.panel}><h2>Sổ thu mua búp chưa được bật</h2><p className={styles.muted}>Cần áp dụng migration <code>20261206150000_leaf_intake_ledger</code> trên Supabase. Sau đó tải lại trang.</p></section>;
  if (state === "error") return <section className={styles.panel}><h2>Chưa tải được sổ thu mua</h2><button type="button" onClick={load}>Thử lại</button></section>;

  return <section className={styles.panel} aria-labelledby="leaf-intake-title">
    <header className={styles.head}>
      <div><p>Sổ lô · đầu vào</p><h2 id="leaf-intake-title">Thu mua búp tươi</h2></div>
      <div className={styles.actions}>
        <select value={month} onChange={e => setMonth(e.target.value)} aria-label="Tháng">
          <option value="all">Tất cả</option>
          {months.map(m => <option key={m} value={m}>Tháng {m.slice(5)}/{m.slice(0, 4)}</option>)}
        </select>
        {manager && <button type="button" className={styles.ghost} onClick={importFactory} disabled={saving}><Download aria-hidden="true"/>Nhập từ app xưởng</button>}
        <button type="button" className={styles.primary} onClick={() => { setForm(blank()); setMessage(""); }}><Plus aria-hidden="true"/>Phiếu thu mua</button>
      </div>
    </header>

    {message && <p className={styles.notice} role="status">{message}</p>}

    <dl className={styles.stats}>
      <div><dt>Búp tươi</dt><dd>{kg(totals.kg)}</dd></div>
      <div><dt>Tiền lá</dt><dd>{money(totals.amount)}</dd></div>
      <div><dt>Giá bình quân</dt><dd>{totals.kg ? money(totals.amount / totals.kg) : "—"}/kg</dd></div>
      <div><dt>Còn nợ nông hộ</dt><dd data-warn={totals.unpaid > 0 || undefined}>{money(totals.unpaid)}</dd></div>
    </dl>

    {form && <form className={styles.form} onSubmit={savePurchase}>
      <label>Ngày<input type="date" value={form.purchased_on} onChange={e => setForm({ ...form, purchased_on: e.target.value })} required/></label>
      <label>Nông hộ
        <span className={styles.inline}>
          <select value={form.grower_id} onChange={e => { const g = growers.find(x => x.id === e.target.value); setForm({ ...form, grower_id: e.target.value, region: g?.region || form.region }); }}>
            <option value="">Chọn nông hộ…</option>
            {growers.filter(g => g.active).map(g => <option key={g.id} value={g.id}>{g.name}{g.region ? ` · ${g.region}` : ""}</option>)}
          </select>
          <button type="button" className={styles.ghost} onClick={() => setGrowerForm({ name: "", region: form.region, commune: "", phone: "" })}>+ Mới</button>
        </span>
      </label>
      <label>Vùng<select value={form.region} onChange={e => setForm({ ...form, region: e.target.value })}><option value="">—</option>{LEAF_REGIONS.map(r => <option key={r}>{r}</option>)}</select></label>
      <label>Phẩm cấp<input value={form.grade} maxLength={80} onChange={e => setForm({ ...form, grade: e.target.value })}/></label>
      <label>Số kg<FormattedNumberInput value={form.qty_kg} step="0.01" onChange={e => setForm({ ...form, qty_kg: e.target.value })}/></label>
      <label>Giá / kg<FormattedNumberInput value={form.price_per_kg} onChange={e => setForm({ ...form, price_per_kg: e.target.value })}/></label>
      <label>Vào lô<select value={form.batch_id} onChange={e => setForm({ ...form, batch_id: e.target.value })}><option value="">Chưa gán lô</option>{batches.map(b => <option key={b.id} value={b.id}>{b.code}</option>)}</select></label>
      <label className={styles.check}><input type="checkbox" checked={form.paid} onChange={e => setForm({ ...form, paid: e.target.checked })}/>Đã trả tiền</label>
      <label className={styles.wide}>Ghi chú<input value={form.notes} maxLength={2000} onChange={e => setForm({ ...form, notes: e.target.value })}/></label>
      <p className={styles.preview}>Thành tiền: <b>{money((Number(form.qty_kg) || 0) * (Number(form.price_per_kg) || 0))}</b></p>
      <div className={styles.formActions}><button type="button" className={styles.ghost} onClick={() => setForm(null)}>Huỷ</button><button className={styles.primary} disabled={saving}>{saving ? "Đang lưu…" : "Lưu phiếu"}</button></div>
    </form>}

    {growerForm && <form className={styles.form} onSubmit={saveGrower} aria-label="Thêm nông hộ">
      <label>Tên nông hộ<input value={growerForm.name} maxLength={160} onChange={e => setGrowerForm({ ...growerForm, name: e.target.value })} autoFocus/></label>
      <label>Vùng<select value={growerForm.region} onChange={e => setGrowerForm({ ...growerForm, region: e.target.value })}><option value="">—</option>{LEAF_REGIONS.map(r => <option key={r}>{r}</option>)}</select></label>
      <label>Xã / thôn<input value={growerForm.commune} maxLength={120} onChange={e => setGrowerForm({ ...growerForm, commune: e.target.value })}/></label>
      <label>Điện thoại<input value={growerForm.phone} maxLength={40} inputMode="tel" onChange={e => setGrowerForm({ ...growerForm, phone: e.target.value })}/></label>
      <div className={styles.formActions}><button type="button" className={styles.ghost} onClick={() => setGrowerForm(null)}>Huỷ</button><button className={styles.primary} disabled={saving}>Thêm nông hộ</button></div>
    </form>}

    {shown.length === 0 ? <div className={styles.empty}><Sprout aria-hidden="true"/><p>Chưa có phiếu thu mua trong tháng này.</p></div> :
    <div className={styles.tableWrap}><table className={styles.table}>
      <thead><tr><th>Ngày</th><th>Nông hộ · vùng</th><th>Phẩm cấp</th><th className={styles.num}>Kg</th><th className={styles.num}>Giá/kg</th><th className={styles.num}>Thành tiền</th><th>Lô</th><th>Thanh toán</th></tr></thead>
      <tbody>{shown.map(row => <tr key={row.id}>
        <td>{new Date(row.purchased_on + "T00:00:00").toLocaleDateString("vi-VN")}</td>
        <td><b>{growerName(row)}</b>{row.region && <small>{row.region}</small>}{row.source === "factory_app" && <span className={styles.tag}>App xưởng</span>}</td>
        <td>{row.grade || "—"}</td>
        <td className={styles.num}>{Number(row.qty_kg).toLocaleString("vi-VN")}</td>
        <td className={styles.num}>{money(row.price_per_kg)}</td>
        <td className={styles.num}>{money(row.amount)}</td>
        <td>{row.batch_id ? batchCode(row.batch_id) || "—" : <button type="button" className={styles.link} onClick={() => setForm({ ...blank(), ...row, qty_kg: String(row.qty_kg), price_per_kg: String(row.price_per_kg), batch_id: "" })}>Gán lô</button>}</td>
        <td><button type="button" className={styles.paid} data-paid={row.paid} onClick={() => togglePaid(row)}>{row.paid ? "Đã trả" : "Chưa trả"}</button></td>
      </tr>)}</tbody>
    </table></div>}

    {yields.length > 0 && <>
      <h3 className={styles.subhead}>Hiệu suất & giá lá theo lô</h3>
      <div className={styles.tableWrap}><table className={styles.table}>
        <thead><tr><th>Lô</th><th className={styles.num}>Búp tươi</th><th className={styles.num}>Thành phẩm</th><th className={styles.num}>Tỷ lệ</th><th className={styles.num}>Tiền lá</th><th className={styles.num}>Giá lá / kg khô</th></tr></thead>
        <tbody>{yields.map(y => <tr key={y.batch_id}>
          <td><b>{y.code}</b></td><td className={styles.num}>{kg(y.leaf_kg)}</td>
          <td className={styles.num}>{y.produced_kg ? kg(y.produced_kg) : <small>Nhập ở “Lô & chất lượng”</small>}</td>
          <td className={styles.num}>{y.yield_pct ? `${Number(y.yield_pct).toLocaleString("vi-VN")}%` : "—"}</td>
          <td className={styles.num}>{money(y.leaf_cost)}</td>
          <td className={styles.num}>{y.leaf_cost_per_dry_kg ? money(y.leaf_cost_per_dry_kg) : "—"}</td>
        </tr>)}</tbody>
      </table></div>
    </>}
  </section>;
}
