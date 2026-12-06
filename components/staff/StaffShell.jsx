"use client";

import { useEffect, useRef, useState } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, ChevronDown, ClipboardCheck, ClipboardList, ExternalLink, Handshake, LogOut, Menu } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { visibleStaffWorkAreas, activeStaffWorkLink, STAFF_MOBILE_TABS } from "./staff-navigation";
import styles from "./StaffShell.module.css";
import LiveTeaTasting from "./LiveTeaTasting";
import { StaffFeaturesContext } from "./StaffFeatures";
import QuickJump from "./QuickJump";

function MenuLabel({ children }) {
  const { pending } = useLinkStatus();
  return <span className={styles.menuLabel} aria-busy={pending}>{children}</span>;
}

export default function StaffShell({ children, tastingUserId, tastingReviewer, partnerNetworkEnabled = false, allowedModules = null, canManageAccess = false }) {
  const pathname = usePathname();
  const router = useRouter();
  const search = useSearchParams();
  const tab = search.get("tab");
  const locationKey = pathname + "?" + (tab || "");
  const menu = useRef(null);
  // Several areas may stay open; the choice is remembered on this device.
  const [openAreas, setOpenAreas] = useState(() => new Set());
  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem("hl-staff-open-areas") || "[]"); if (Array.isArray(saved)) setOpenAreas(new Set(saved)); } catch { /* storage unavailable */ }
  }, []);
  function toggleArea(id) {
    setOpenAreas(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      try { localStorage.setItem("hl-staff-open-areas", JSON.stringify([...next])); } catch { /* storage unavailable */ }
      return next;
    });
  }
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (menu.current) menu.current.open = false; }, [locationKey]);
  if (pathname === "/admin/login" || pathname === "/admin/legacy") return children;
  const areas = visibleStaffWorkAreas(allowedModules, partnerNetworkEnabled, canManageAccess);
  const home = allowedModules === null ? "/admin" : allowedModules.includes("work") ? "/admin/work" : "/admin";
  const current = activeStaffWorkLink(areas, pathname, search);
  const tabIcons = { "/admin": CalendarDays, "/admin/orders": ClipboardList, "/admin/pipeline": Handshake, "/admin/work": ClipboardCheck };
  const mobileTabs = STAFF_MOBILE_TABS.filter(tab => tab.module === null ? allowedModules === null : allowedModules === null || allowedModules.includes(tab.module));
  const jumpItems = [
    ...(allowedModules === null ? [{ href: "/admin", label: "Hôm nay", area: "Tổng quan", description: "Việc trong ngày, nhắc hẹn và chỉ số chính." }] : []),
    ...areas.flatMap(area => area.links.map(link => ({ href: link.href, label: link.label, description: link.description, external: link.external, area: area.label }))),
  ];
  const isOpen = id => openAreas.has(id) || current?.area === id || (allowedModules !== null && areas.length === 1);
  const canOpen = module => allowedModules === null || allowedModules.includes(module);
  const dock = [
    allowedModules === null && { href: "/admin", label: "Hôm nay", icon: CalendarDays },
    canOpen("orders") && { href: "/admin/orders", label: "Đơn hàng", icon: ClipboardList },
    canOpen("pipeline") && { href: "/admin/pipeline", label: "Khách hàng", icon: Handshake },
    canOpen("work") && { href: "/admin/work", label: "Việc", icon: ClipboardCheck },
  ].filter(Boolean);
  function prefetchOnIntent(event) {
    const anchor = event.target.closest("a[href]");
    if (!anchor || navigator.connection?.saveData) return;
    const url = new URL(anchor.href, window.location.origin);
    if (url.origin === window.location.origin && url.pathname.startsWith("/admin") && url.pathname !== pathname) {
      router.prefetch(url.pathname + url.search);
    }
  }
  const navigation = <>
    {allowedModules === null && <Link prefetch={false} href="/admin" aria-current={pathname === "/admin" ? "page" : undefined}><CalendarDays/><MenuLabel>Hôm nay</MenuLabel></Link>}
    {areas.map(({ id, label, icon: Icon, links }) => {
      const open = isOpen(id);
      return <section key={id} className={styles.navArea}>
        <button type="button" aria-expanded={open} data-current={current?.area === id} onClick={() => toggleArea(id)}>
          <Icon aria-hidden="true"/><span>{label}</span><ChevronDown aria-hidden="true"/>
        </button>
        {open && <ul>{links.map(item => <li key={item.href}>{item.external
          ? <a href={item.href} target="_blank" rel="noreferrer">{item.label}<ExternalLink aria-hidden="true"/></a>
          : <Link href={item.href} prefetch={false} aria-current={item.href === current?.href ? "page" : undefined}>
            <MenuLabel>{item.label}</MenuLabel>
          </Link>}</li>)}</ul>}
      </section>;
    })}
  </>;
  async function logout() {
    setLeaving(true); setError("");
    try {
      const { error: failure } = await createClient().auth.signOut();
      if (failure) throw failure;
      router.replace("/admin/login"); router.refresh();
    } catch { setError("Chưa đăng xuất được. Hãy thử lại."); setLeaving(false); }
  }
  return <StaffFeaturesContext.Provider value={{ partnerNetworkEnabled: partnerNetworkEnabled && (allowedModules === null || allowedModules.includes("partnerNetwork")), allowedModules }}><div className={styles.shell} data-staff-shell onPointerOver={prefetchOnIntent} onFocus={prefetchOnIntent}>
    <a href="#staff-content" className={styles.skip}>Đến nội dung công việc</a>
    <aside className={styles.sidebar} data-staff-navigation>
      <Link href={home} className={styles.brand}><span aria-hidden="true">皇龍</span><b>Hoàng Long<small>Bàn làm việc</small></b></Link>
      <div className={styles.desktop}><QuickJump items={jumpItems}/></div>
      <nav aria-label="Điều hướng công việc" className={styles.desktop}>{navigation}</nav>
      <details ref={menu} className={styles.mobile} onKeyDown={event => { if(event.key === "Escape") { menu.current.open = false; menu.current.querySelector("summary").focus(); } }}>
        <summary aria-label={`Menu công việc · ${current?.label || "Hôm nay"}`}><Menu aria-hidden="true"/><span>{current?.label || "Hôm nay"}</span></summary>
        <nav aria-label="Điều hướng công việc trên điện thoại">{navigation}</nav>
      </details>
      <div className={styles.account}><button onClick={logout} disabled={leaving} aria-label="Đăng xuất"><LogOut/><span>{leaving ? "Đang đăng xuất…" : "Đăng xuất"}</span></button>{error && <p role="alert">{error}</p>}</div>
    </aside>
    {mobileTabs.length > 0 && <nav className={styles.tabBar} aria-label="Lối tắt trên điện thoại">
      {mobileTabs.map(tab => { const Icon = tabIcons[tab.href]; const active = tab.href === "/admin" ? pathname === "/admin" : pathname.startsWith(tab.href);
        return <Link key={tab.href} href={tab.href} prefetch={false} aria-current={active ? "page" : undefined}><Icon aria-hidden="true"/><span>{tab.label}</span></Link>; })}
      <button type="button" onClick={() => { if (menu.current) { menu.current.open = true; menu.current.scrollIntoView({ block: "start" }); menu.current.querySelector("summary")?.focus(); } }}><Menu aria-hidden="true"/><span>Menu</span></button>
    </nav>}
    <div id="staff-content" tabIndex={-1} className={styles.content}>
      {tastingUserId && ["/admin", "/admin/work"].includes(pathname) && <LiveTeaTasting key={tastingUserId} userId={tastingUserId} reviewer={tastingReviewer}/>}
      {children}
    </div>
    {dock.length > 1 && <nav className={styles.dock} aria-label="Lối tắt trên điện thoại">
      {dock.map(({ href, label, icon: Icon }) => <Link key={href} href={href} prefetch={false} aria-current={(href === "/admin" ? pathname === href : pathname.startsWith(href)) ? "page" : undefined}><Icon aria-hidden="true"/><span>{label}</span></Link>)}
      <button type="button" onClick={() => { window.scrollTo({ top: 0 }); if (menu.current) menu.current.open = true; }}><Menu aria-hidden="true"/><span>Tất cả</span></button>
    </nav>}
  </div></StaffFeaturesContext.Provider>;
}
