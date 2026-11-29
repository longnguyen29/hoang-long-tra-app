"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { INFUSION_FIELDS } from "@/lib/tea-tasting";
import styles from "./TeaTasting.module.css";

export async function tastingRequest(query, body, userId, signal) {
  const { data: { session } } = await createClient().auth.getSession();
  if (!session || (userId && session.user.id !== userId)) throw new Error("Phiên đăng nhập đã đổi. Hãy mở lại trang.");
  const response = await fetch("/api/staff/tea-tastings" + query, {
    method: body ? "POST" : "GET", cache: "no-store", signal,
    headers: { Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || "Chưa hoàn tất. Vui lòng thử lại.");
    error.status = response.status;
    throw error;
  }
  return data;
}

const stamp = value => new Date(value).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });

function SheetDetails({ sheet, children }) {
  return <details className={styles.sheet}>
    <summary><strong>{sheet.tea}</strong> · {sheet.infusions.length} lượt nước
      <small>{stamp(sheet.submitted_at)} · {sheet.approved_at ? "Đã duyệt" : "Chờ duyệt"}</small>
    </summary>
    {sheet.notes && <p>{sheet.notes}</p>}
    <ol>{sheet.infusions.map((row, index) => <li key={row.id}>
      <strong>Nước {index + 1}</strong> · {stamp(row.at)}{row.seconds && " · " + row.seconds + " giây"}
      {INFUSION_FIELDS.filter(({ key }) => row[key]).map(({ key, label }) => <p key={key}><b>{label}</b> · {row[key]}</p>)}
    </li>)}</ol>
    {children}
  </details>;
}

export function TastingList({ view, customer, userId, onChanged }) {
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setRows(null); setError("");
    const params = new URLSearchParams({ view, offset: String(page * 20) });
    if (customer) params.set("customer", customer.id);
    tastingRequest("?" + params, null, userId, controller.signal)
      .then(data => { if (!controller.signal.aborted) setRows(data.rows); })
      .catch(() => { if (!controller.signal.aborted) setError("Chưa tải được phiếu thử trà."); });
    return () => controller.abort();
  }, [view, customer?.id, userId, page, revision]);

  async function act(id) {
    setBusy(true); setError(""); setMessage("");
    try {
      const body = view === "pending" ? { action: "approve", id } : { action: "link", id, customer: customer.id };
      await tastingRequest("", body, userId);
      setMessage(view === "pending" ? "Đã duyệt. Có thể gắn phiếu từ hồ sơ khách." : "Đã gắn phiếu cho " + customer.business_name + ".");
      setRevision(n => n + 1);
      onChanged?.();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  const empty = { mine: "Bạn chưa gửi phiếu nào.", pending: "Không có phiếu chờ duyệt.", available: "Chưa có phiếu đã duyệt để gắn.", customer: "Hồ sơ này chưa có phiếu thử trà." };
  return <div className={styles.list}>
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">{error} <button type="button" onClick={() => setRevision(n => n + 1)}>Tải lại</button></p>}
    {!rows && !error && <p role="status">Đang tải phiếu…</p>}
    {rows?.length === 0 && <p>{page ? "Đã xem hết các phiếu." : empty[view]}</p>}
    {rows?.map(sheet => <SheetDetails key={sheet.id} sheet={sheet}>
      {view === "pending" && <button type="button" disabled={busy} onClick={() => act(sheet.id)}>Duyệt phiếu</button>}
      {view === "available" && <button type="button" disabled={busy} onClick={() => act(sheet.id)}>Gắn cho {customer.business_name}</button>}
    </SheetDetails>)}
    <div className={styles.actions}>
      {page > 0 && <button type="button" disabled={busy} onClick={() => setPage(n => n - 1)}>Phiếu mới hơn</button>}
      {rows?.length === 20 && <button type="button" disabled={busy} onClick={() => setPage(n => n + 1)}>Phiếu cũ hơn</button>}
    </div>
  </div>;
}

export function CustomerTastingSheets({ customer }) {
  const [choosing, setChoosing] = useState(false);
  const [revision, setRevision] = useState(0);
  return <section className={styles.customer}>
    <div className={styles.bar}><h3>Phiếu thử trà của khách</h3>
      <button type="button" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>{choosing ? "Đóng danh sách" : "Gắn phiếu đã duyệt"}</button>
    </div>
    {choosing && <div className={styles.picker}><h4>Chọn phiếu để gắn cho {customer.business_name}</h4>
      <TastingList view="available" customer={customer} onChanged={() => setRevision(n => n + 1)} />
    </div>}
    <TastingList key={revision} view="customer" customer={customer} />
  </section>;
}
