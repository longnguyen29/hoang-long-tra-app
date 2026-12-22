"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Minus, Phone, Plus } from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { GIFT_SETS, GIFT_TEAS, MAX_GIFT_QUANTITY, findGiftSet, giftEstimate, teaRate, validGiftQuantity } from "@/lib/gift-boxes";
import { EVENT_CONTACT } from "@/lib/event-contact";
import PublicSiteHeader from "./PublicSiteHeader";
import QuickEnquiry from "./QuickEnquiry";
import styles from "./GiftBoxes.module.css";

export default function GiftBoxes({ initialBox, initialSet, initialTea, initialQuantity }) {
  const { locale: lang } = useLocale();
  const vi = lang === "vi";
  const [selection, setSelection] = useState(() => findGiftSet(initialBox, initialSet) || findGiftSet(initialBox) || GIFT_SETS[0]);
  const { box } = selection;
  const [tea, setTea] = useState(() => GIFT_TEAS.find(item => item.id === initialTea) || selection.tea);
  const [quantity, setQuantity] = useState(validGiftQuantity(initialQuantity) ? String(initialQuantity) : "1");
  const qty = Number(quantity);
  const valid = /^\d+$/.test(quantity) && validGiftQuantity(qty);
  const estimate = giftEstimate(selection, tea, valid ? qty : 1, lang);

  function remember(changes) {
    const url = new URL(window.location.href);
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
          <h3 className={styles.label} id="gift-suggestions">{vi ? "Gợi ý theo ngân sách" : "Gifts by budget"}</h3>
          <div className={styles.selector} role="group" aria-labelledby="gift-suggestions">
            {GIFT_SETS.map(item => <button type="button" key={item.id} aria-pressed={selection === item && tea === item.tea}
              onClick={() => {
                setSelection(item);
                setTea(item.tea);
                remember({ box: item.box.id, set: item.id, tea: item.tea.id });
              }}>
              <img src={`/gifts/${item.box.id}.webp`} alt=""/>
              <span><strong>{item.box.name[lang]}</strong><small>{item.tea.name[lang]} · {item.grams} g</small></span>
              <b>{giftEstimate(item, item.tea, 1, lang).unit}</b>
            </button>)}
          </div>
          <p className={styles.story}>{box.story[lang]}</p>
        </div>
        <div className={styles.builder}>
          <div className={styles.offer} aria-live="polite">
            <span className={styles.label}>{vi ? "Giá mỗi bộ · Đã gồm trà" : "Per gift · Tea included"}</span>
            <strong>{estimate.unit}</strong>
            <span>{box.name[lang]} · {tea.name[lang]} · {selection.pack[lang]}</span>
          </div>
          <fieldset className={styles.teas}>
            <legend>{vi ? "Chọn trà cho hộp quà" : "Choose your tea"}</legend>
            <div className={styles.options}>
              {GIFT_TEAS.map(item => <label key={item.id} className={styles.option}>
                <input type="radio" name="gift-tea" value={item.id} checked={tea === item}
                  onChange={() => { setTea(item); remember({ tea: item.id }); }}/>
                <span><strong>{item.name[lang]}</strong><small>{teaRate(item, lang)}</small></span>
              </label>)}
            </div>
          </fieldset>
          <div className={styles.breakdown} aria-live="polite">
            <span>{vi ? "Giá vỏ hộp" : "Box price"}</span>
            <strong>{estimate.shell}</strong>
            <span>{vi ? "Tiền trà" : "Tea"} · {selection.grams} g</span>
            <strong>{estimate.teaCost}</strong>
            {tea.perCake && <small>{vi ? "Trà tách từ bánh. Hoàng Long sẽ báo giá phần trà trong hộp theo trọng lượng thực tế." : "This tea is portioned from a cake. We’ll quote the portion by weight."}</small>}
          </div>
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
          <p className={styles.terms}>{vi ? "Giá mỗi hộp gồm vỏ và trà theo khối lượng thực tế. Hoàng Long sẽ xác nhận tổng tiền và phí giao qua Zalo." : "Each gift includes the box and tea priced by weight. We’ll confirm the total and delivery fee on Zalo."}</p>
          <div className={styles.checkout}>
            <div className={styles.subtotal} role="status">
              <span>{vi ? "Tổng dự kiến" : "Estimated total"}</span><strong>{valid ? estimate.total : "—"}</strong>
            </div>
            <QuickEnquiry giftSet={selection} giftTea={tea} giftQuantity={valid ? qty : 0} giftEstimate={estimate} buttonClass={styles.quote}/>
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
