"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Phone } from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { GIFT_BOXES } from "@/lib/gift-boxes";
import { EVENT_CONTACT } from "@/lib/event-contact";
import PublicSiteHeader from "./PublicSiteHeader";
import QuickEnquiry from "./QuickEnquiry";
import styles from "./GiftBoxes.module.css";

export default function GiftBoxes({ initialBox }) {
  const { locale: lang } = useLocale();
  const vi = lang === "vi";
  const [selection, setSelection] = useState(initialBox);
  const box = GIFT_BOXES.find(item => item.id === selection) || GIFT_BOXES[0];

  function selectBox(id) {
    setSelection(id);
    const url = new URL(window.location.href);
    url.searchParams.set("box", id);
    window.history.replaceState(window.history.state, "", url);
  }

  return <div className={styles.page} data-no-translate>
    <PublicSiteHeader/>
    <main>
      <section className={styles.feature} data-box={box.id} aria-labelledby="gift-heading">
        <div className={styles.photo}>
          <img key={box.id} src={`/gifts/${box.id}.webp`} alt={box.alt[lang]} fetchPriority="high"/>
        </div>
        <div className={styles.copy}>
          <h1 id="gift-heading" className={styles.label}>{vi ? "Hộp quà trà" : "Tea gift boxes"}</h1>
          <div aria-live="polite" aria-atomic="true">
            <h2>{box.name[lang]}</h2>
            <strong>{box.detail[lang]}</strong>
            <p>{box.story[lang]}</p>
          </div>
          <div className={styles.actions}>
            <QuickEnquiry key={box.id} giftBox={box} buttonClass={styles.quote}/>
            <a href={`tel:${EVENT_CONTACT.phone}`}><Phone size={16} aria-hidden="true"/>{EVENT_CONTACT.phoneLabel}</a>
          </div>
          <small>{vi ? "Hình ảnh minh hoạ. Hoàng Long sẽ xác nhận mẫu hộp, trà và giá theo số lượng." : "Illustrative design. Hoàng Long will confirm packaging, teas and pricing for your quantity."}</small>
        </div>
        <div className={styles.selector} role="group" aria-label={vi ? "Chọn mẫu hộp" : "Choose a design"}>
          {GIFT_BOXES.map(item => <button type="button" key={item.id} aria-pressed={box === item} onClick={() => selectBox(item.id)}>
            <img src={`/gifts/${item.id}.webp`} alt=""/>
            <span>{item.name[lang]}</span>
            {box === item && <Check size={18} aria-hidden="true"/>}
          </button>)}
        </div>
      </section>
      <nav className={styles.more} aria-label={vi ? "Cửa hàng" : "Shop"}>
        <Link href={`/shop?lang=${lang}`}><ArrowLeft size={16}/>{vi ? "Cửa hàng trà" : "Tea shop"}</Link>
        <Link href={`/shop?lang=${lang}#tea-bundles`}>{vi ? "Bộ trà không kèm hộp" : "Unboxed tea sets"}<ArrowRight size={16}/></Link>
      </nav>
    </main>
  </div>;
}
