"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Minus, Phone, Plus } from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { GIFT_BOXES, GIFT_TEAS, MAX_GIFT_QUANTITY, validGiftQuantity } from "@/lib/gift-boxes";
import { RETAIL_BUNDLES, resolveRetailBundle } from "@/lib/retail-bundles";
import { EVENT_CONTACT } from "@/lib/event-contact";
import { useRetailCart } from "./RetailCartProvider";
import PublicSiteHeader from "./PublicSiteHeader";
import QuickEnquiry from "./QuickEnquiry";
import styles from "./GiftBoxes.module.css";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

export default function GiftBoxes({ initialBox, initialTea, initialQuantity }) {
  const { locale: lang } = useLocale();
  const vi = lang === "vi";
  const { products, catalogStatus } = useRetailCart();
  const [box, setBox] = useState(() => GIFT_BOXES.find(item => item.id === initialBox) || GIFT_BOXES[0]);
  const [tea, setTea] = useState(() => GIFT_TEAS.find(item => item.id === initialTea) || GIFT_TEAS[0]);
  const [quantity, setQuantity] = useState(validGiftQuantity(initialQuantity) ? String(initialQuantity) : "1");
  const qty = Number(quantity);
  const valid = /^\d+$/.test(quantity) && validGiftQuantity(qty);
  const choices = GIFT_TEAS.map(item => {
    const bundle = RETAIL_BUNDLES.find(entry => entry.id === item.id);
    const result = resolveRetailBundle(bundle, products);
    const priced = catalogStatus === "ready" && result.canAdd;
    const enough = priced && result.lines.every(line => line.stock === null || line.stock >= line.qty * qty);
    return { item, price: priced ? result.subtotal : null, enough };
  });
  const selected = choices.find(choice => choice.item === tea);
  const pending = catalogStatus === "loading" && tea.id !== "custom";
  const total = !valid ? "—" : pending ? "…" : selected.enough ? money.format(selected.price * qty)
    : vi ? "Theo báo giá" : "On request";

  function remember(key, value) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    window.history.replaceState(window.history.state, "", url);
  }

  function changeQuantity(value) {
    setQuantity(value);
    remember("qty", /^\d+$/.test(value) && validGiftQuantity(Number(value)) ? String(Number(value)) : "");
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
          <div className={styles.selector} role="group" aria-label={vi ? "Chọn mẫu hộp" : "Choose a design"}>
            {GIFT_BOXES.map(item => <button type="button" key={item.id} aria-pressed={box === item}
              onClick={() => { setBox(item); remember("box", item.id); }}>
              <img src={`/gifts/${item.id}.webp`} alt=""/>
              <span>{item.name[lang]}</span>
            </button>)}
          </div>
          <p className={styles.story}>{box.story[lang]}</p>
        </div>
        <div className={styles.builder}>
          <fieldset className={styles.teas}>
            <legend>{vi ? "Chọn trà trong hộp" : "Choose your teas"}</legend>
            {choices.map(({ item, price }) => <label key={item.id} className={styles.pair}>
              <input type="radio" name="gift-tea" value={item.id} checked={tea === item}
                onChange={() => { setTea(item); remember("tea", item.id); }}/>
              <span><strong>{item.name[lang]}</strong><small>{item.contents[lang]}</small></span>
              {item.id !== "custom" && <b>{price ? money.format(price) : catalogStatus === "loading" ? "…" : vi ? "Hỏi giá" : "On request"}</b>}
              {item.id === "custom" && tea === item && <Check size={18} aria-hidden="true"/>}
            </label>)}
          </fieldset>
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
          <p className={styles.terms}>{vi ? "Giá trà chưa gồm hộp và phí giao. Hoàng Long sẽ xác nhận tổng tiền qua Zalo trước khi bạn đặt hàng." : "Tea prices exclude the box and delivery. We’ll confirm the full price on Zalo before you order."}</p>
          <div className={styles.checkout}>
            <div className={styles.subtotal} role="status">
              <span>{vi ? "Tạm tính tiền trà" : "Tea subtotal"}</span><strong>{total}</strong>
            </div>
            <QuickEnquiry giftBox={box} giftTea={tea} giftQuantity={valid ? qty : 0} giftTotal={total} buttonClass={styles.quote}/>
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
