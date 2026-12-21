"use client";

import { useCallback, useEffect, useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, ClipboardCheck, Layers3, Leaf, Minus, Plus, RotateCcw, RotateCw, Truck } from "lucide-react";
import { orderStageMeta, reconcileOrderStage } from "@/lib/order-flow";
import OrderGraph from "./OrderGraph";
import SystemMap from "./SystemMap";
import styles from "./OrderJourneyMap.module.css";

const phases = [
  { id: "confirm", zone: "Bàn đơn hàng", label: "Chốt đơn", icon: ClipboardCheck, stages: ["new_order", "confirm_details"],
    detail: "Kiểm tra mặt hàng, số lượng, giá, địa chỉ và mốc giao. Khi các bên đã thống nhất, mở xác nhận đơn ngay trong chi tiết đơn." },
  { id: "prepare", zone: "Xưởng trà", label: "Chuẩn bị trà", icon: Leaf, stages: ["prepare_materials", "production", "packing"],
    detail: "Đơn sỉ có thể qua chuẩn bị trà và sản xuất trước khi đóng gói. Đơn lẻ thường đi từ xác nhận thẳng đến đóng gói." },
  { id: "ship", zone: "Khu xuất hàng", label: "Đang giao", icon: Truck, stages: ["shipping"],
    detail: "Theo dõi vận đơn. Khi bàn giao, dùng biên bản giao nhận trong chi tiết đơn để đối chiếu mã lô và số lượng thực nhận." },
  { id: "complete", zone: "Hồ sơ đơn", label: "Hoàn tất", icon: CircleCheck, stages: ["completed"],
    detail: "Tra lại đơn đã đóng và lịch sử của khách khi cần đối chiếu hoặc chuẩn bị đơn tiếp theo." },
];

function summarize(orders) {
  const stages = new Map();
  for (const order of orders) {
    const stage = reconcileOrderStage(order.stage, order.status);
    const entry = stages.get(stage) || { count: 0, blocked: 0, waiting: 0 };
    entry.count += 1;
    if (stage !== "completed" && order.health === "blocked") entry.blocked += 1;
    if (stage !== "completed" && order.health === "waiting") entry.waiting += 1;
    stages.set(stage, entry);
  }
  return phases.map(phase => {
    const steps = phase.stages.map(id => ({ ...orderStageMeta(id), count: 0, blocked: 0, waiting: 0, ...stages.get(id) }));
    return {
      ...phase, steps,
      count: steps.reduce((sum, step) => sum + step.count, 0),
      waiting: steps.reduce((sum, step) => sum + step.waiting, 0),
      blocked: steps.reduce((sum, step) => sum + step.blocked, 0),
    };
  });
}

const refreshMs = 30000;
const initialCamera = { yaw: -0.27, pitch: 0.16, zoom: 1 };
const workspaceLinks = [
  ["pipeline", "/admin/pipeline", "Khách & báo giá"],
  ["operations", "/admin/operations", "Vận hành & tài chính"],
  ["procedures", "/admin/procedures", "Quy trình"],
  ["documents", "/admin/documents", "Tài liệu"],
];

export default function OrderJourneyMap({ supabase, allowedModules }) {
  const id = useId();
  const [view, setView] = useState("orders");
  const [snapshot, setSnapshot] = useState(null);
  const [unavailable, setUnavailable] = useState(false);
  const [camera, setCamera] = useState(initialCamera);
  const [graphUnavailable, setGraphUnavailable] = useState(false);
  const useFlatFallback = useCallback(() => setGraphUnavailable(true), []);
  const [flat, setFlat] = useState(false);
  const [selection, setSelection] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const flatView = flat || graphUnavailable;

  useEffect(() => {
    let stopped = false;
    let busy = false;
    const controller = new AbortController();
    async function refresh() {
      if (stopped || busy || document.hidden) return;
      busy = true;
      try {
        const { data, count, error } = await supabase.from("orders")
          .select("stage,status,health", { count: "exact" })
          .order("ts", { ascending: false }).order("id", { ascending: false }).limit(1000)
          .abortSignal(controller.signal);
        if (error || !Array.isArray(data)) throw new Error("order_snapshot_unavailable");
        if (!stopped) {
          setSnapshot({ orders: data, total: count ?? data.length, at: new Date() });
          setUnavailable(false);
        }
      } catch {
        if (!stopped) setUnavailable(true);
      } finally {
        busy = false;
      }
    }
    refresh();
    const timer = window.setInterval(refresh, refreshMs);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      stopped = true;
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [supabase, attempt]);

  const journey = summarize(snapshot?.orders || []);
  const activePhases = journey.slice(0, -1);
  const current = journey.find(phase => phase.id === selection)
    || activePhases.find(phase => phase.blocked) || activePhases.find(phase => phase.count) || journey[0];
  const totals = [
    ["Đang xử lý", "count"], ["Đang chờ", "waiting"], ["Bị vướng", "blocked"],
  ].map(([label, key]) => ({ label, key, value: activePhases.reduce((sum, phase) => sum + phase[key], 0) }));
  const links = workspaceLinks.filter(([key]) => allowedModules === null || allowedModules.includes(key));

  return <section className={styles.map} aria-labelledby={id}>
    <header className={styles.header}>
      <div><h2 id={id}>Toàn cảnh vận hành</h2>
        <p className={styles.status} data-stale={unavailable}>{unavailable
          ? <>{snapshot ? "Mất kết nối · đang hiển thị lượt cập nhật gần nhất" : "Chưa tải được số liệu đơn hàng"} <button type="button" onClick={() => setAttempt(value => value + 1)}>Thử lại</button></>
          : snapshot ? `Cập nhật lúc ${snapshot.at.toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}` : "Đang tải số liệu đơn hàng…"}</p>
      </div>
      <dl className={styles.totals}>{totals.map(({ label, key, value }) =>
        <div key={key} data-kind={key}><dt>{label}</dt><dd>{snapshot ? value : "—"}</dd></div>)}</dl>
    </header>
    <div className={styles.viewSwitch} role="group" aria-label="Chế độ toàn cảnh">
      <button type="button" aria-pressed={view === "orders"} onClick={() => setView("orders")}>Luồng đơn</button>
      <button type="button" aria-pressed={view === "system"} onClick={() => setView("system")}>Bản đồ hệ thống</button>
    </div>
    {view === "system" ? <SystemMap supabase={supabase} allowedModules={allowedModules} /> : <>
    {snapshot && snapshot.total > snapshot.orders.length && <p className={styles.coverage}>Số liệu từ {snapshot.orders.length.toLocaleString("vi-VN")} đơn mới nhất trên tổng {snapshot.total.toLocaleString("vi-VN")} đơn.</p>}
    <div className={styles.scene} data-flat={flatView}>
      <div className={styles.controls}>
        {!flatView && <div role="group" className={styles.cameraButtons} aria-label="Điều khiển góc nhìn">
          <button type="button" onClick={() => setCamera(value => ({ ...value, yaw: value.yaw - 0.24 }))} aria-label="Xoay trái"><RotateCcw size={16} /></button>
          <button type="button" onClick={() => setCamera(value => ({ ...value, yaw: value.yaw + 0.24 }))} aria-label="Xoay phải"><RotateCw size={16} /></button>
          <button type="button" disabled={camera.zoom <= 0.8} aria-label="Thu nhỏ"
            onClick={() => setCamera(value => ({ ...value, zoom: Math.max(0.8, value.zoom - 0.15) }))}><Minus size={17} /></button>
          <button type="button" disabled={camera.zoom >= 1.45} aria-label="Phóng to"
            onClick={() => setCamera(value => ({ ...value, zoom: Math.min(1.45, value.zoom + 0.15) }))}><Plus size={17} /></button>
        </div>}
        {!graphUnavailable && <button type="button" aria-pressed={flat} onClick={() => setFlat(value => !value)}>
          <Layers3 size={16} aria-hidden="true" />{flat ? "Mở đồ thị 3D" : "Xem dạng phẳng"}
        </button>}
      </div>
      {flatView ? <div className={styles.track} role="group" aria-label="Các khu xử lý đơn trà">
        {journey.map(({ id: phaseId, zone, label, icon: Icon, count, blocked }) =>
          <button key={phaseId} type="button" data-phase={phaseId}
            aria-pressed={phaseId === current.id} aria-controls={id + "-detail"} className={styles.stop} onClick={() => setSelection(phaseId)}>
            <span className={styles.zone}>{zone}</span><span className={styles.icon}><Icon size={23} aria-hidden="true" /></span>
            <span className={styles.count}>{snapshot ? count : "—"} <small>đơn</small></span><span className={styles.label}>{label}</span>
            {snapshot && blocked > 0 && <span className={styles.blocked}>{blocked} bị vướng</span>}
          </button>)}
      </div> : <>
        <OrderGraph phases={journey} current={current.id} snapshot={snapshot} controls={camera}
          onCameraChange={setCamera} onSelect={setSelection} detailId={id + "-detail"} onUnavailable={useFlatFallback} />
        <p className={styles.graphHint}>Kéo để xoay · Chọn cụm để xem đơn</p>
      </>}
    </div>
    <div className={styles.detail} id={id + "-detail"}>
      <div><h3>{current.zone} · {current.label}</h3><p>{current.detail}</p></div>
      <ul>{current.steps.map(step => <li key={step.id}>
        <Link href={`/admin/orders?stage=${step.id}#orders`}>
          <span>{step.label}{snapshot && step.blocked > 0 && <small className={styles.blocked}>{step.blocked} bị vướng</small>}</span>
          <b>{snapshot ? step.count : "—"}</b><ArrowRight size={16} aria-hidden="true" />
        </Link>
      </li>)}</ul>
    </div>
    {links.length > 0 && <nav className={styles.shortcuts} aria-label="Công cụ vận hành">{links.map(([key, href, label]) =>
      <Link key={key} href={href}>{label}<ArrowRight size={14} aria-hidden="true" /></Link>)}</nav>}
    </>}
  </section>;
}
