"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Archive, Cog, GitBranch, NotebookPen, Package, Receipt, Target, Users } from "lucide-react";
import ScreenBar from "./ScreenBar";
import { factorySections, movementBalance } from "@/lib/factory-archive";
import styles from "./FactoryArchive.module.css";

const money = v => `${Math.round(Number(v) || 0).toLocaleString("vi-VN")}đ`;
const day = v => (v ? new Date(v).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "—");
const ICONS = { machines: Cog, process: GitBranch, logs: NotebookPen, stock: Package, costs: Receipt, goals: Target, people: Users };

/** Read-only home for everything the old factory app (quan-ly) stored. */
export default function FactoryArchive({ supabase }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState("machines");

  const load = useCallback(async () => {
    setFailed(false);
    const { data: archive, error } = await supabase.rpc("factory_archive");
    if (error) { setFailed(true); return; }
    setData(archive || {});
  }, [supabase]);
  useEffect(() => { load(); }, [load]);

  const s = useMemo(() => factorySections(data || {}), [data]);
  const machineName = id => s.machines.find(m => m.id === id)?.name || "";
  const processName = id => s.process.find(p => p.id === id)?.name || "";

  const tabs = [
    ["machines", "Máy móc", s.machines.length], ["process", "Quy trình chế biến", s.process.length],
    ["logs", "Nhật ký sản xuất", s.logs.length], ["stock", "Kho Km117 & Sóc Sơn", s.km117.movements.length + s.socSon.movements.length],
    ["costs", "Chi phí & năng lượng", s.expenses.length + s.wood.length], ["goals", "Mục tiêu", s.goals.length], ["people", "Công nhân", s.workers.length],
  ];

  return <main className={styles.page}>
    <ScreenBar area="Kho & sản xuất" title="Xưởng (lưu trữ)" onRefresh={load} loading={!data && !failed}/>
    <header className={styles.heading}>
      <p>Từ app quản lý xưởng · chỉ đọc</p>
      <h1>Xưởng Km117</h1>
      <span>Toàn bộ dữ liệu của app xưởng cũ, giữ nguyên trong cơ sở dữ liệu Hoàng Long. Thu mua búp đã chuyển sang <Link href="/admin/operations?tab=intake">Thu mua búp</Link>; nhập liệu mới làm ở các mục tương ứng trong Kho &amp; sản xuất.</span>
    </header>
    <nav className={styles.tabs} aria-label="Mục lưu trữ xưởng">
      {tabs.map(([id, label, count]) => { const Icon = ICONS[id]; return <button key={id} type="button" data-active={tab === id} onClick={() => setTab(id)}><Icon aria-hidden="true"/>{label}<span>{count}</span></button>; })}
    </nav>

    {failed && <p className={styles.error} role="alert">Chưa tải được dữ liệu xưởng. <button type="button" onClick={load}>Thử lại</button></p>}
    {!data && !failed && <p className={styles.muted}>Đang tải…</p>}

    {data && <section className={styles.body}>
      {tab === "machines" && (s.machines.length ? s.machines.map(m => <article key={m.id} className={styles.card}>
        <header><h2>{m.name}</h2><span>{m.category}</span></header>
        <dl className={styles.facts}>
          {m.controlSettings && <div><dt>Thông số vận hành</dt><dd>{m.controlSettings}</dd></div>}
          {m.watchPoints && <div><dt>Điểm cần theo dõi</dt><dd>{m.watchPoints}</dd></div>}
          {m.avgDuration && <div><dt>Thời gian</dt><dd>{m.avgDuration}</dd></div>}
        </dl>
        {m.issues?.length > 0 && <><h3>Sự cố thường gặp</h3><table className={styles.table}><thead><tr><th>Hiện tượng</th><th>Nguyên nhân</th><th>Cách xử lý</th></tr></thead><tbody>{m.issues.map((i, n) => <tr key={n}><td>{i.symptom}</td><td>{i.cause}</td><td>{i.fix}</td></tr>)}</tbody></table></>}
        {m.parts?.length > 0 && <><h3>Phụ tùng thay thế</h3><table className={styles.table}><thead><tr><th>Phụ tùng</th><th>Chu kỳ</th><th className={styles.num}>Chi phí</th><th>Nơi mua</th></tr></thead><tbody>{m.parts.map((p, n) => <tr key={n}><td>{p.name}</td><td>{p.interval}</td><td className={styles.num}>{money(p.cost)}</td><td>{p.supplier}</td></tr>)}</tbody></table></>}
        {m.contacts?.length > 0 && <p className={styles.muted}>Liên hệ: {m.contacts.map(c => `${c.name} (${c.role}) ${c.phone}`).join(" · ")}</p>}
        {m.notes && <p className={styles.note}>{m.notes}</p>}
      </article>) : <Empty/>)}

      {tab === "process" && (s.process.length ? <div className={styles.grid}>{s.process.map(p => <article key={p.id} className={styles.card}>
        <h2>{p.name}</h2>
        <ol className={styles.steps}>{[...(p.steps || [])].sort((a, b) => a.order - b.order).map(step => <li key={step.id}><b>{step.name}</b>{(step.duration || step.machineId) && <small>{[step.duration, machineName(step.machineId)].filter(Boolean).join(" · ")}</small>}</li>)}</ol>
      </article>)}</div> : <Empty/>)}

      {tab === "logs" && (s.logs.length ? <table className={styles.table}><thead><tr><th>Ngày</th><th>Quy trình · công đoạn</th><th>Máy</th><th>Người vận hành</th><th className={styles.num}>Mẻ</th><th>Giờ</th><th>Ghi chú</th></tr></thead>
        <tbody>{s.logs.map(l => <tr key={l.id}><td>{day(l.date)}</td><td>{processName(l.processId)}<small>{l.stepName}</small></td><td>{machineName(l.machineId) || "—"}</td><td>{l.operator}</td><td className={styles.num}>{l.batchQty} {l.unit}</td><td>{[l.startTime, l.endTime].filter(Boolean).join("–")}</td><td>{l.notes}</td></tr>)}</tbody></table> : <Empty/>)}

      {tab === "stock" && <div className={styles.grid}>{[["Kho Km117", s.km117], ["Kho Sóc Sơn", s.socSon]].map(([title, store]) => <article key={title} className={styles.card}>
        <h2>{title}</h2>
        {store.movements.length === 0 ? <Empty/> : <table className={styles.table}><thead><tr><th>Ngày</th><th>Mặt hàng</th><th>Loại</th><th className={styles.num}>SL</th><th>Lý do</th></tr></thead>
          <tbody>{store.movements.map(m => <tr key={m.id}><td>{day(m.date)}</td><td>{store.items.find(i => i.id === m.itemId)?.name || <small>Mặt hàng không còn trong danh mục</small>}</td><td>{m.type}</td><td className={styles.num}>{m.qty}</td><td>{m.reason}</td></tr>)}</tbody></table>}
        {store.movements.length > 0 && <p className={styles.muted}>Chênh lệch nhập − xuất: <b>{movementBalance(store.movements)}</b></p>}
      </article>)}</div>}

      {tab === "costs" && <div className={styles.grid}>
        <article className={styles.card}><h2>Chi phí</h2>{s.expenses.length ? <table className={styles.table}><thead><tr><th>Ngày</th><th>Nội dung</th><th>Nhóm</th><th className={styles.num}>Số tiền</th><th>Hình thức</th></tr></thead>
          <tbody>{s.expenses.map(e => <tr key={e.id}><td>{day(e.date)}</td><td>{e.description}</td><td>{e.category}</td><td className={styles.num}>{money(e.amount)}</td><td>{e.method}</td></tr>)}</tbody></table> : <Empty/>}
          <p className={styles.muted}>Chi phí mới ghi ở <Link href="/admin/operations/expenses">Chi phí</Link>.</p></article>
        <article className={styles.card}><h2>Năng lượng (củi, than, điện)</h2>{s.wood.length ? <table className={styles.table}><tbody>{s.wood.map(w => <tr key={w.id}><td>{day(w.date)}</td><td>{w.type || w.fuel || "—"}</td><td className={styles.num}>{w.qty ?? w.amount} {w.unit || ""}</td><td className={styles.num}>{w.cost ? money(w.cost) : ""}</td></tr>)}</tbody></table> : <Empty/>}</article>
      </div>}

      {tab === "goals" && (s.goals.length ? <div className={styles.grid}>{s.goals.map(g => <article key={g.id} className={styles.card}>
        <p className={styles.tag}>{g.status} · {g.priority}</p><h2>{g.title}</h2>{g.description && <p>{g.description}</p>}{g.dueDate && <p className={styles.muted}>Hạn: {day(g.dueDate)}</p>}
      </article>)}<p className={styles.muted}>Mục tiêu mới giao ở <Link href="/admin/work">Giao việc</Link>.</p></div> : <Empty/>)}

      {tab === "people" && (s.workers.length ? <table className={styles.table}><tbody>{s.workers.map(w => <tr key={w.id}><td>{w.name}</td><td>{w.role}</td><td>{w.phone}</td></tr>)}</tbody></table> : <Empty/>)}

      <p className={styles.footnote}><Archive aria-hidden="true"/> Cập nhật lần cuối trong app xưởng: {day(s.lastUpdated)}. Dữ liệu này chỉ để tra cứu và không bị thay đổi.</p>
    </section>}
  </main>;
}

function Empty() { return <p className={styles.empty}>Chưa có dữ liệu.</p>; }
