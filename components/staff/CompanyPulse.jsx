"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Landmark } from "lucide-react";
import { buildCompanyDesk, deskHeadline } from "@/lib/company-desk";
import { loadCompanyDesk } from "@/lib/company-desk-data";
import styles from "./CompanyPulse.module.css";

/** One line on "Hôm nay": is the company's paperwork all right? */
export default function CompanyPulse({ supabase, revision }) {
  const [desk, setDesk] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    loadCompanyDesk(supabase).then(data => { if (active) { setDesk(buildCompanyDesk(data)); setFailed(false); } })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [supabase, revision]);
  const detail = !desk ? "" : desk.now[0] ? `${desk.now[0].title} · ${desk.now[0].detail}`
    : desk.unarmed.length ? `${desk.unarmed.length} hạn nhà nước chưa bật nhắc`
    : desk.soon[0] ? `Sắp tới: ${desk.soon[0].title} · ${desk.soon[0].detail}`
    : desk.unknown ? `${desk.unknown} giấy tờ chưa kiểm` : "Không có gì đến hạn";
  return <Link href="/admin/company" className={styles.pulse} data-verdict={failed ? "unsure" : desk?.verdict} aria-busy={!desk && !failed}>
    <Landmark aria-hidden="true"/>
    <span><b>{failed ? "Chưa kiểm tra được giấy tờ công ty" : desk ? deskHeadline(desk) : "Đang xem giấy tờ công ty…"}</b><small>{failed ? "Mở Sổ công ty để thử lại" : detail}</small></span>
    <ArrowRight aria-hidden="true"/>
  </Link>;
}
