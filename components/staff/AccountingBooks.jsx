"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { ACCOUNTS, formatVnDate } from "@/lib/accounting-ledger";
import styles from "./AccountingBooks.module.css";

const vnd = value => (Number(value) || 0).toLocaleString("vi-VN");
const now = () => { const d = new Date(Date.now() + 7 * 3600_000); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 }; };

function presets() {
  const { year, month } = now();
  const prevMonth = month === 1 ? { year: year - 1, index: 12 } : { year, index: month - 1 };
  const quarter = Math.ceil(month / 3);
  const prevQuarter = quarter === 1 ? { year: year - 1, index: 4 } : { year, index: quarter - 1 };
  return [
    { label: "Tháng này", kind: "month", year, index: month },
    { label: "Tháng trước", kind: "month", ...prevMonth },
    { label: "Quý này", kind: "quarter", year, index: quarter },
    { label: "Quý trước", kind: "quarter", ...prevQuarter },
    { label: "Năm nay", kind: "year", year, index: 1 },
    { label: "Năm trước", kind: "year", year: year - 1, index: 1 },
  ];
}

// Sổ kế toán tự động: every shipped order, collection, expense and leaf purchase
// is posted on the fly into Thông tư 133 registers; export as one Excel file.
export default function AccountingBooks({ supabase }) {
  const initial = useMemo(() => presets()[0], []);
  const [period, setPeriod] = useState({ kind: initial.kind, year: initial.year, index: initial.index });
  const [cash, setCash] = useState("111");
  const [data, setData] = useState(null);
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  const query = useMemo(() => new URLSearchParams({ kind: period.kind, year: String(period.year), index: String(period.index), cash, leafCash: cash }).toString(), [period, cash]);

  const call = useCallback(async (suffix) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Phiên đăng nhập đã hết hạn.");
    const response = await fetch(`/api/staff/accounting/export?${query}${suffix}`, { headers: { Authorization: `Bearer ${session.access_token}` } });
    if (!response.ok) throw new Error(response.status === 401 ? "Chỉ quản lý mới xem được sổ kế toán." : "Không tải được số liệu. Thử lại sau ít phút.");
    return response;
  }, [supabase, query]);

  const load = useCallback(async () => {
    setState("loading"); setError("");
    try { setData(await (await call("&format=json")).json()); setState("ready"); }
    catch (e) { setError(e.message); setState("error"); }
  }, [call]);

  useEffect(() => { load(); }, [load]);

  async function download() {
    setState("downloading"); setError("");
    try {
      const blob = await (await call("")).blob();
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement("a"), { href: url, download: `so-ke-toan-hoang-long-${data?.period?.slug || "ky"}.xlsx` });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setState("ready");
    } catch (e) { setError(e.message); setState("error"); }
  }

  const totals = (data?.summary || []).reduce((t, m) => ({ revenue: t.revenue + m.revenue, vat: t.vat + m.vat, collected: t.collected + m.collected, spend: t.spend + m.cogs + m.selling + m.admin, leaf: t.leaf + m.leaf, result: t.result + m.result }), { revenue: 0, vat: 0, collected: 0, spend: 0, leaf: 0, result: 0 });
  const { year } = now();

  return <section className={styles.books} aria-labelledby="books-title">
    <header className={styles.head}>
      <div>
        <p className={styles.eyebrow}>Tài chính · Thông tư 133/2016/TT-BTC</p>
        <h1 id="books-title">Sổ kế toán tự động</h1>
        <p>Mỗi đơn đã giao, khoản thu, khoản chi và phiếu thu mua búp được tự động ghi vào sổ theo mẫu của Bộ Tài chính. Chọn kỳ rồi tải về một file Excel gồm đủ các sổ.</p>
      </div>
      <button type="button" className={styles.primary} onClick={download} disabled={state === "loading" || state === "downloading"}>
        <Download aria-hidden="true"/> {state === "downloading" ? "Đang tạo file…" : `Tải sổ ${data?.period?.label || ""}`}
      </button>
    </header>

    <div className={styles.controls}>
      <div className={styles.presets} role="group" aria-label="Chọn nhanh kỳ">
        {presets().map(p => <button key={p.label} type="button" aria-pressed={p.kind === period.kind && p.year === period.year && p.index === period.index} onClick={() => setPeriod({ kind: p.kind, year: p.year, index: p.index })}>{p.label}</button>)}
      </div>
      <label>Kỳ
        <select value={period.kind} onChange={e => setPeriod(p => ({ ...p, kind: e.target.value, index: 1 }))}>
          <option value="month">Tháng</option><option value="quarter">Quý</option><option value="year">Năm</option>
        </select>
      </label>
      {period.kind !== "year" && <label>{period.kind === "month" ? "Tháng" : "Quý"}
        <select value={period.index} onChange={e => setPeriod(p => ({ ...p, index: Number(e.target.value) }))}>
          {Array.from({ length: period.kind === "month" ? 12 : 4 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
      </label>}
      <label>Năm
        <select value={period.year} onChange={e => setPeriod(p => ({ ...p, year: Number(e.target.value) }))}>
          {Array.from({ length: 6 }, (_, i) => year - i).map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </label>
      <label>Khoản chi đã trả ghi
        <select value={cash} onChange={e => setCash(e.target.value)}>
          <option value="111">Tiền mặt (TK 111)</option><option value="112">Chuyển khoản (TK 112)</option>
        </select>
      </label>
      <button type="button" className={styles.ghost} onClick={load} aria-label="Tải lại số liệu"><RefreshCw aria-hidden="true"/></button>
    </div>

    {error && <p className={styles.error} role="alert">{error}</p>}
    {state === "loading" && !data && <p className={styles.muted}>Đang ghi sổ…</p>}

    {data && <>
      <dl className={styles.kpis}>
        <div><dt>Doanh thu thuần</dt><dd>{vnd(totals.revenue)}</dd></div>
        <div><dt>Thuế GTGT đầu ra</dt><dd>{vnd(totals.vat)}</dd></div>
        <div><dt>Tiền đã thu</dt><dd>{vnd(totals.collected)}</dd></div>
        <div><dt>Chi phí ghi nhận</dt><dd>{vnd(totals.spend)}</dd></div>
        <div><dt>Thu mua búp</dt><dd>{vnd(totals.leaf)}</dd></div>
        <div><dt>Kết quả tạm tính</dt><dd data-negative={totals.result < 0 || undefined}>{vnd(totals.result)}</dd></div>
      </dl>

      {data.issues?.length > 0 && <details className={styles.issues} open={data.issues.length <= 6}>
        <summary>{data.issues.length} điểm cần bổ sung trước khi khóa sổ</summary>
        <ul>{data.issues.slice(0, 60).map((issue, i) => <li key={`${issue.ref}-${i}`}>{issue.message}</li>)}</ul>
      </details>}

      <h2 className={styles.h2}>Cân đối tài khoản · {data.period.label}</h2>
      <div className={styles.tableWrap}>
        <table>
          <thead><tr><th>TK</th><th>Tên tài khoản</th><th>Dư đầu Nợ</th><th>Dư đầu Có</th><th>PS Nợ</th><th>PS Có</th><th>Dư cuối Nợ</th><th>Dư cuối Có</th></tr></thead>
          <tbody>{data.balances.map(b => <tr key={b.account}><td>{b.account}</td><td>{b.name}</td><td>{vnd(b.openingDebit)}</td><td>{vnd(b.openingCredit)}</td><td>{vnd(b.debit)}</td><td>{vnd(b.credit)}</td><td>{vnd(b.closingDebit)}</td><td>{vnd(b.closingCredit)}</td></tr>)}</tbody>
        </table>
      </div>

      <h2 className={styles.h2}>Nhật ký chung (S03a-DNN) · {data.journalCount} dòng</h2>
      <div className={styles.tableWrap}>
        <table>
          <thead><tr><th>Ngày</th><th>Chứng từ</th><th>Diễn giải</th><th>TK</th><th>Nợ</th><th>Có</th></tr></thead>
          <tbody>{data.journal.map(r => <tr key={r.line}><td>{formatVnDate(r.date)}</td><td>{r.no}</td><td>{r.description}</td><td title={ACCOUNTS[r.account]}>{r.account}</td><td>{r.debit ? vnd(r.debit) : ""}</td><td>{r.credit ? vnd(r.credit) : ""}</td></tr>)}</tbody>
        </table>
        {data.journalCount > data.journal.length && <p className={styles.muted}>Hiển thị {data.journal.length} dòng đầu — file Excel có đủ {data.journalCount} dòng.</p>}
      </div>

      <p className={styles.note}>File Excel gồm: Tổng hợp theo tháng · S03a-DNN Nhật ký chung · S03b-DNN Sổ Cái · S03a1/S03a2 Nhật ký thu, chi tiền · S03a3 Nhật ký mua hàng · S03a4 Nhật ký bán hàng · S04a-DNN Sổ quỹ tiền mặt · S05-DNN Sổ tiền gửi ngân hàng · F01-DNN Bảng cân đối tài khoản · Bảng kê thu mua 02/TNDN · Danh sách kiểm tra. Đây là sổ lập tự động để kế toán rà soát, đối chiếu hóa đơn điện tử và ký trước khi lưu trữ hoặc nộp.</p>
    </>}
  </section>;
}
