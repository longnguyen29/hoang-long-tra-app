"use client";

import { useRef, useState } from "react";

export default function SampleDispatch({ sample, supabase, onUpdated }) {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function dispatch() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await supabase.from("sample_requests")
        .update({ status: "sent", unread: false })
        .eq("id", sample.id).eq("status", "new")
        .select("id,status,sent_at,unread").maybeSingle();
      if (result.error) throw result.error;
      let current = result.data;
      if (!current) {
        // A second operator may already have dispatched or closed this request.
        const latest = await supabase.from("sample_requests")
          .select("id,status,sent_at,unread").eq("id", sample.id).single();
        if (latest.error || latest.data?.status === "new") throw new Error("dispatch_unconfirmed");
        current = latest.data;
      }
      await onUpdated(current);
    } catch (failure) {
      setError(failure?.message?.includes("prospect_suppressed")
        ? "Hồ sơ đã được đánh dấu không liên hệ. Chưa ghi nhận bàn giao."
        : "Chưa xác nhận được bàn giao. Tải lại để kiểm tra trạng thái.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return <div>
    <button className="hl-button hl-button--primary" type="button" disabled={busy} onClick={dispatch}>
      {busy ? "Đang ghi nhận…" : "Đã giao cho đơn vị vận chuyển"}
    </button>
    {error && <p role="alert">{error}</p>}
  </div>;
}
