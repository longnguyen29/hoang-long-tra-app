"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Crown, Minus, Phone, Plus } from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { GIFT_BOXES, GIFT_TIERS, MAX_GIFT_QUANTITY, giftMoney, validGiftQuantity } from "@/lib/gift-boxes";
import { EVENT_CONTACT } from "@/lib/event-contact";
import PublicSiteHeader from "./PublicSiteHeader";
import QuickEnquiry from "./QuickEnquiry";
import styles from "./GiftBoxes.module.css";

export default function GiftBoxes({ initialBox, initialTier, initialQuantity }) {
  const { locale: lang } = useLocale();
  const vi = lang === "vi";
  const [box, setBox] = useState(() => GIFT_BOXES.find(item => item.id === initialBox) || GIFT_BOXES[0]);
  const [tier, setTier] = useState(() => GIFT_TIERS.find(item => item.id === initialTier) || GIFT_TIERS[0]);
  const edition = box[tier.id];
  const [quantity, setQuantity] = useState(validGiftQuantity(initialQuantity) ? String(initialQuantity) : "1");
  const qty = Number(quantity);
  const valid = /^\d+$/.test(quantity) && validGiftQuantity(qty);

  function remember(changes) {
    const url = new URL(window.location.href);
    url.searchParams.delete("tea");
    url.searchParams.delete("set");
    for (const [key, value] of Object.entries(changes)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(window.history.state, "", url);
  }

  function changeQuantity(value) {
    setQuantity(value);
    remember({ qty: /^\d+$/.test(value) && validGiftQuantity(Number(value)) ? String(Number(value)) : "" });
  }

  return <div className={styles.page} data-no-translate>
    <PublicSiteHeader/>
    <main>
      <section className={styles.feature} data-box={box.id} aria-labelledby="gift-heading">
        <div className={styles.visual}>
          <div className={styles.photo}>
            <img key={box.id} src={`/gifts/${box.id}.webp`} alt={box.alt[lang]} fetchPriority="high"/>
            <div aria-live="polite" aria-atomic="true">
              <h1 id="gift-heading" className={styles.label}>{vi ? "Hộp quà trà" : "Tea gift boxes"}</h1>
              <h2>{box.name[lang]}</h2>
              <span>{box.detail[lang]}</span>
            </div>
          </div>
          <div className={styles.selector} role="group" aria-label={vi ? "Chọn mẫu hộp" : "Choose a box"}>
            {GIFT_BOXES.map(item => <button type="button" key={item.id} aria-pressed={box === item}
              onClick={() => { setBox(item); remember({ box: item.id }); }}>
              <img src={`/gifts/${item.id}.webp`} alt=""/>
              <span>{item.name[lang]}</span>
            </button>)}
          </div>
          <p className={styles.story}>{box.story[lang]}</p>
        </div>
        <div className={styles.builder}>
          <fieldset className={styles.editions}>
            <legend>{vi ? "Chọn phiên bản" : "Choose an edition"}</legend>
            <p>{box.name[lang]} · {box.pack[lang]}</p>
            {GIFT_TIERS.map(item => <label key={item.id} className={styles.option}>
              <input type="radio" name="gift-tier" value={item.id} checked={tier === item}
                onChange={() => { setTier(item); remember({ tier: item.id }); }}/>
              <strong>{item[lang]}{item.id === "premium" && <Crown size={18} aria-hidden="true"/>}</strong>
              <b>{giftMoney(box[item.id].price)}</b>
              <span>{box[item.id].tea[lang]}</span>
            </label>)}
          </fieldset>
          {edition.note && <p className={styles.terms}>{edition.note[lang]}</p>}
          <div className={styles.quantity}>
            <label htmlFor="gift-quantity">{vi ? "Số hộp" : "Boxes"}</label>
            <div>
              <button type="button" aria-label={vi ? "Giảm số hộp" : "Fewer boxes"} disabled={valid && qty <= 1}
                onClick={() => changeQuantity(String(valid ? qty - 1 : 1))}><Minus size={16}/></button>
              <input id="gift-quantity" inputMode="numeric" value={quantity} aria-invalid={!valid}
                aria-describedby={!valid ? "gift-quantity-error" : undefined}
                onChange={e => changeQuantity(e.target.value)}/>
              <button type="button" aria-label={vi ? "Tăng số hộp" : "More boxes"} disabled={valid && qty >= MAX_GIFT_QUANTITY}
                onClick={() => changeQuantity(String(valid ? qty + 1 : 1))}><Plus size={16}/></button>
            </div>
          </div>
          {!valid && <small id="gift-quantity-error" role="alert">{vi ? "Nhập từ 1 đến 9.999 hộp." : "Enter 1 to 9,999 boxes."}</small>}
          <p className={styles.terms}>{vi ? "Giá đã gồm hộp và trà. Hoàng Long sẽ xác nhận đơn và phí giao qua Zalo." : "Prices include the box and tea. We’ll confirm your order and delivery fee on Zalo."}</p>
          <div className={styles.checkout}>
            <div className={styles.subtotal} role="status">
              <span>{vi ? "Tổng dự kiến" : "Estimated total"}</span><strong>{valid ? giftMoney(edition.price * qty) : "—"}</strong>
            </div>
            <QuickEnquiry giftBox={box} giftTier={tier} giftQuantity={valid ? qty : 0} buttonClass={styles.quote}/>
          </div>
          <div className={styles.help}>
            <small>{vi ? "Hình ảnh hộp minh hoạ" : "Illustrative box images"}</small>
            <a href={`tel:${EVENT_CONTACT.phone}`}><Phone size={15} aria-hidden="true"/>{EVENT_CONTACT.phoneLabel}</a>
          </div>
        </div>
      </section>
      <nav className={styles.more} aria-label={vi ? "Cửa hàng" : "Shop"}>
        <Link href={`/shop?lang=${lang}`}><ArrowLeft size={16}/>{vi ? "Cửa hàng trà" : "Tea shop"}</Link>
        <Link href={`/shop?lang=${lang}#tea-bundles`}>{vi ? "Mua bộ trà không kèm hộp" : "Buy unboxed tea sets"}<ArrowRight size={16}/></Link>
      </nav>
    </main>
  </div>;
}
