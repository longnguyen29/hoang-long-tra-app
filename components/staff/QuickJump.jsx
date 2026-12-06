"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import styles from "./QuickJump.module.css";
import { rankQuickJump } from "@/lib/quick-jump";

/** ⌘K / Ctrl+K palette over every admin tool this person may open. */
export default function QuickJump({ items }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef(null);
  const results = useMemo(() => rankQuickJump(items, query).slice(0, 12), [items, query]);

  useEffect(() => {
    function onKey(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(value => !value);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) { setQuery(""); setActive(0); requestAnimationFrame(() => input.current?.focus()); }
  }, [open]);

  function go(item) {
    if (!item) return;
    setOpen(false);
    if (item.external) window.open(item.href, "_blank", "noopener");
    else router.push(item.href);
  }

  function onKeyDown(event) {
    if (event.key === "Escape") { event.preventDefault(); setOpen(false); }
    else if (event.key === "ArrowDown") { event.preventDefault(); setActive(i => Math.min(i + 1, results.length - 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive(i => Math.max(i - 1, 0)); }
    else if (event.key === "Enter") { event.preventDefault(); go(results[active]); }
  }

  return <>
    <button type="button" className={styles.trigger} onClick={() => setOpen(true)} aria-haspopup="dialog">
      <Search aria-hidden="true"/><span>Tìm nhanh</span><kbd>⌘K</kbd>
    </button>
    {open && <div className={styles.backdrop} onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <div role="dialog" aria-modal="true" aria-label="Tìm nhanh công cụ" className={styles.panel} onKeyDown={onKeyDown}>
        <label className={styles.field}>
          <Search aria-hidden="true"/>
          <input ref={input} value={query} onChange={event => { setQuery(event.target.value); setActive(0); }}
            placeholder="Gõ tên công cụ: đơn hàng, công nợ, giá vốn…" aria-controls="quick-jump-results" autoComplete="off"/>
        </label>
        <ul id="quick-jump-results" role="listbox" className={styles.list}>
          {results.length === 0 && <li className={styles.empty}>Không có công cụ khớp “{query}”.</li>}
          {results.map((item, index) => <li key={item.href} role="option" aria-selected={index === active}
            onMouseEnter={() => setActive(index)} onClick={() => go(item)}>
            <span><b>{item.label}</b>{item.description && <small>{item.description}</small>}</span>
            <em>{item.area}</em>
            {index === active && <CornerDownLeft aria-hidden="true"/>}
          </li>)}
        </ul>
        <p className={styles.hint}>↑↓ để chọn · Enter để mở · Esc để đóng</p>
      </div>
    </div>}
  </>;
}
