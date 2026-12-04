"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { houseDateKey } from "@/lib/dashboard-calendar";
import { readReceivables } from "@/lib/receivable-worklist";
import { TODAY_AREAS, TODAY_BUCKETS, buildTodayQueue, dueText, readAll, todayCsv } from "@/lib/today-queue";
import styles from "./TodayDesk.module.css";

// [key, label shown when it fails, table, newest-first column]
const SOURCES = [
  ["orders", "đơn hàng", "orders", "ts"],
  ["followups", "hỏi thăm mẫu", "sample_followups", "due_at"],
  ["tasks", "việc được giao", "work_tasks", "due_at"],
  ["staff", "nhân viên", "staff_profiles", "created_at", "user_id"],
  ["opportunities", "khách hàng", "trade_opportunities", "updated_at"],
  ["samples", "yêu cầu mẫu", "sample_requests", "ts"],
  ["recipes", "công thức", "recipes", "updated_at"],
  ["recipeVersions", "phiên bản công thức", "recipe_versions", "created_at"],
  ["quotes", "báo giá", "trade_quotes", "created_at"],
  ["partners", "đối tác sỉ", "wholesale_accounts", "created_at"],
  ["directoryLinks", "liên kết đơn", "customer_directory_order_links", "order_id", "order_id"],
];
// Customer next steps are only trustworthy when all of their inputs loaded.
const JOURNEY = ["opportunities", "samples", "recipes", "recipeVersions", "quotes", "orders", "partners", "directoryLinks", "receivables"];

export async function loadTodayData(client) {
  const results = await Promise.all([
    ...SOURCES.map(([, , table, column, tie = "id"]) => readAll(() => {
      const query = client.from(table).select("*").order(column, { ascending: false });
      return column === tie ? query : query.order(tie);
    })),
    readReceivables(client),
  ]);
  const keys = [...SOURCES.map(([key, label]) => [key, label]), ["receivables", "công nợ"]];
  const data = {}, failed = [];
  keys.forEach(([key, label], index) => {
    const result = results[index];
    if (result.error) failed.push({ key, label });
    data[key] = result.error ? [] : result.data;
  });
  if (failed.some(item => JOURNEY.includes(item.key))) data.opportunities = [];
  return { data, failed };
}

export default function TodayDesk({ supabase: provided }) {
  const supabase = useMemo(() => provided || createClient(), [provided]);
  const [state, setState] = useState({ loading: true, items: [], failed: [], at: null });
  const [area, setArea] = useState("all");
  const [owner, setOwner] = useState("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState({});

  const load = useCallback(async () => {
    setState(previous => ({ ...previous, loading: true }));
    try {
      const { data, failed } = await loadTodayData(supabase);
      setState({ loading: false, items: buildTodayQueue(data), failed, at: new Date() });
    } catch {
      setState({ loading: false, items: [], failed: [{ key: "all", label: "toàn bộ dữ liệu" }], at: null });
    }
  }, [supabase]);
  useEffect(() => { load(); }, [load]);

  const today = houseDateKey();
  const owners = [...new Set(state.items.map(item => item.owner))].sort((a, b) => a.localeCompare(b, "vi"));
  const needle = query.trim().toLocaleLowerCase("vi");
  const scoped = state.items.filter(item => (owner === "all" || item.owner === owner)
    && (!needle || `${item.title} ${item.detail}`.toLocaleLowerCase("vi").includes(needle)));
  const shown = scoped.filter(item => area === "all" || item.area === area);

  function download() {
    const url = URL.createObjectURL(new Blob([todayCsv(shown, today)], { type: "text/csv;charset=utf-8" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `viec-can-lam-${today}.csv` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <main className={styles.page}>
    <header className={styles.head}>
      <div><h1>Việc cần làm</h1>
        <p role="status">{state.loading ? "Đang tải dữ liệu…" : state.at ? `Cập nhật ${state.at.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}` : "Chưa tải được"}</p></div>
      <div className={styles.tools}>
        <button onClick={load} disabled={state.loading}><RefreshCw size={16} aria-hidden="true"/>Làm mới</button>
        <button onClick={download} disabled={state.loading || !shown.length}><Download size={16} aria-hidden="true"/>Tải CSV</button>
      </div>
    </header>
    {state.failed.length > 0 && <p role="alert" className={styles.warn}>Chưa tải được: {state.failed.map(item => item.label).join(", ")}. Danh sách bên dưới có thể thiếu việc.</p>}
    <div className={styles.chips} role="group" aria-label="Lọc theo mảng">
      {[{ id: "all", label: "Tất cả" }, ...TODAY_AREAS].map(item => <button key={item.id} aria-pressed={area === item.id} onClick={() => setArea(item.id)}>
        {item.label}<b>{scoped.filter(row => item.id === "all" || row.area === item.id).length}</b></button>)}
    </div>
    <div className={styles.filters}>
      <label>Tìm<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Tên khách, mã đơn, việc"/></label>
      <label>Phụ trách / đang chờ<select value={owner} onChange={event => setOwner(event.target.value)}><option value="all">Mọi người</option>{owners.map(name => <option key={name}>{name}</option>)}</select></label>
    </div>
    {!state.loading && !shown.length && <p className={styles.empty}>{state.failed.length ? "Chưa thể xác nhận là hết việc." : state.items.length ? "Không có việc khớp bộ lọc." : "Không còn việc đang mở."}</p>}
    {TODAY_BUCKETS.map(bucket => {
      const rows = shown.filter(item => item.bucket === bucket.id);
      if (!rows.length) return null;
      const max = limit[bucket.id] || 20;
      return <section key={bucket.id} className={styles.group} data-bucket={bucket.id}>
        <h2>{bucket.label}<span>{rows.length}</span></h2>
        <ul>{rows.slice(0, max).map(item => <li key={item.id}>
          <span className={styles.due}>{dueText(item, today)}</span>
          <div><strong>{item.title}</strong>{item.detail && <small>{item.detail}</small>}</div>
          <span className={styles.owner}>{item.owner === "Chưa rõ" ? "" : item.owner}</span>
          <Link href={item.href} prefetch={false}>{item.action}</Link>
        </li>)}</ul>
        {rows.length > max && <button className={styles.more} onClick={() => setLimit(previous => ({ ...previous, [bucket.id]: max + 50 }))}>Xem thêm {rows.length - max} việc</button>}
      </section>;
    })}
  </main>;
}
