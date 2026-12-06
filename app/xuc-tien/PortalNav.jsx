"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import styles from "./portal.module.css";

export default function PortalNav({ items }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  return <nav className={styles.nav} aria-label="Điều hướng cổng hợp tác">
    <button type="button" className={styles.menuButton} aria-expanded={open} aria-controls="portal-menu" onClick={() => setOpen(value => !value)}>
      {open ? <X aria-hidden="true"/> : <Menu aria-hidden="true"/>}<span>Danh mục</span>
    </button>
    <ul id="portal-menu" data-open={open}>
      {items.map(item => {
        const current = item.href === "/xuc-tien" ? pathname === item.href : pathname.startsWith(item.href);
        return <li key={item.href}><Link href={item.href} aria-current={current ? "page" : undefined} data-cta={item.href.endsWith("lien-he") || undefined}>{item.label}</Link></li>;
      })}
    </ul>
  </nav>;
}
