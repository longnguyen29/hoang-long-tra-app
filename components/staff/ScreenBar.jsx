"use client";

import Link from "next/link";
import { ChevronRight, RefreshCw } from "lucide-react";
import styles from "./ScreenBar.module.css";

/** Shared top bar for admin screens: where you are + refresh. Navigation and
 *  sign-out live in the shell, so screens no longer repeat them. */
export default function ScreenBar({ area, title, onRefresh, loading = false, children }) {
  return <div className={styles.bar}>
    <nav aria-label="Vị trí" className={styles.crumbs}>
      <Link href="/admin">Hôm nay</Link>
      {area && <><ChevronRight aria-hidden="true"/><span>{area}</span></>}
      {title && <><ChevronRight aria-hidden="true"/><b aria-current="page">{title}</b></>}
    </nav>
    <div className={styles.actions}>
      {children}
      {onRefresh && <button type="button" onClick={onRefresh} disabled={loading} aria-label="Làm mới dữ liệu"><RefreshCw className={loading ? styles.spin : ""} aria-hidden="true"/><span>Làm mới</span></button>}
    </div>
  </div>;
}
