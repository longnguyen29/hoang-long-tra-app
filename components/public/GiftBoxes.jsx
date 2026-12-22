"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Crown, Minus, Phone, Plus, ShoppingBag } from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { GIFT_BOXES, GIFT_INCLUDES, GIFT_TIERS, giftMoney, giftProductId, isGiftProduct } from "@/lib/gift-boxes";
import { EVENT_CONTACT } from "@/lib/event-contact";
import { RETAIL_CART_MAX } from "@/lib/retail-cart";
import { retailOptions } from "@/lib/retail-catalog";
import { useRetailCart } from "./RetailCartProvider";
import { GIFT_STORIES } from "@/lib/gift-stories";
import GiftCard from "./GiftCard";
import GiftGuide from "./GiftGuide";
import experience from "./GiftExperience.module.css";
import GiftPhotos from "./GiftPhotos";
import styles from "./GiftBoxes.module.css";

const validGiftQuantity = qty => Number.isInteger(qty) && qty > 0 && qty <= RETAIL_CART_MAX;

export default function GiftBoxes({ initialBox, initialTier, initialQuantity }) {
  const { locale: lang } = useLocale();
  const vi = lang === "vi";
  const [box, setBox] = useState(() => GIFT_BOXES.find(item => item.id === initialBox) || GIFT_BOXES[0]);
  const [tier, setTier] = useState(() => GIFT_TIERS.find(item => item.id === initialTier) || GIFT_TIERS[0]);
  const { products, catalogStatus, cart, addSelection, openCart } = useRetailCart();
  const [feedback, setFeedback] = useState("");
  const edition = box[tier.id];
  const story = GIFT_STORIES[box.id];
  const cardTrigger = useRef(null);
  const selection = useRef(null);
  const catalog = new Map(products.filter(isGiftProduct)
    .flatMap(retailOptions).map(option => [option.key, option]));
  const options = GIFT_TIERS.map(item => catalog.get(giftProductId(box, item)));
  const selected = options[GIFT_TIERS.indexOf(tier)];
  const count = Object.values(cart).reduce((sum, value) => sum + value, 0);
  const remaining = Math.min(RETAIL_CART_MAX, selected?.stock ?? RETAIL_CART_MAX) - (cart[selected?.key] || 0);
  const [quantity, setQuantity] = useState(validGiftQuantity(initialQuantity) ? String(initialQuantity) : "1");
  const qty = Number(quantity);
  const valid = /^\d+$/.test(quantity) && validGiftQuantity(qty);

  function addGift() {
    if (!valid || !selected?.orderable || !addSelection([{ key: selected.key, qty }])) {
      setFeedback("error");
      return;
    }
    changeQuantity("1");
    setFeedback("added");
  }

  function remember(changes) {
    setFeedback("");
    const url = new URL(window.location.href);
    url.searchParams.delete("tea");
    url.searchParams.delete("set");
    for (const [key, value] of Object.entries(changes)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(window.history.state, "", url);
  }

  function chooseEdition(design, version) {
    setBox(design);
    setTier(version);
    remember({ box: design.id, tier: version.id });
    selection.current.focus({ preventScroll: true });
    selection.current.scrollIntoView({ block: "nearest" });
  }

  function changeQuantity(value) {
    setQuantity(value);
    remember({ qty: /^\d+$/.test(value) && validGiftQuantity(Number(value)) ? String(Number(value)) : "" });
  }

  return <div className={styles.page}>
    <section className={styles.feature} data-box={box.id} aria-labelledby="gift-heading">
      <div className={styles.visual}>
        <GiftPhotos box={box} lang={lang} />
        <div className={styles.selector} role="group" aria-label={vi ? "Chọn mẫu hộp" : "Choose a box"}>
          {GIFT_BOXES.map(item => <button type="button" key={item.id} aria-pressed={box === item}
            onClick={() => { setBox(item); remember({ box: item.id }); }}>
            <img src={`/gifts/${item.id}.webp`} alt=""/>
            <span>{item.name[lang]}</span>
            <small aria-hidden="true">{giftMoney(catalog.get(giftProductId(item, tier))?.price ?? item[tier.id].price)}</small>
          </button>)}
        </div>
        <div className={experience.actions}>
          <GiftGuide lang={lang} options={catalog} ready={catalogStatus === "ready"} onChoose={chooseEdition}/>
          <GiftCard box={box} lang={lang} trigger={cardTrigger}/>
        </div>
      </div>
      <div className={styles.builder}>
        <fieldset ref={selection} tabIndex={-1} className={styles.editions}>
          <legend>{vi ? "Chọn phiên bản" : "Choose an edition"}</legend>
          <p><span>{box.name[lang]} · {box.pack[lang]}</span>
            <span className={styles.includes}><ShoppingBag size={16} aria-hidden="true"/>{GIFT_INCLUDES[lang]}</span>
          </p>
          {GIFT_TIERS.map((item, index) => <label key={item.id} className={styles.option}>
            <input type="radio" name="gift-tier" value={item.id} checked={tier === item}
              onChange={() => { setTier(item); remember({ tier: item.id }); }}/>
            <strong>{item[lang]}{item.id === "premium" && <Crown size={18} aria-hidden="true"/>}</strong>
            <b>{giftMoney(options[index]?.price ?? box[item.id].price)}</b>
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
            <button type="button" aria-label={vi ? "Tăng số hộp" : "More boxes"} disabled={valid && qty >= remaining}
              onClick={() => changeQuantity(String(valid ? qty + 1 : 1))}><Plus size={16}/></button>
          </div>
        </div>
        {!valid && <small id="gift-quantity-error" role="alert">{vi ? "Nhập từ 1 đến 1.000 hộp." : "Enter 1 to 1,000 boxes."}</small>}
        <p className={styles.terms}>{vi ? "Giá trọn bộ. Bạn có thể thêm nhiều mẫu hộp vào cùng một đơn." : "You can mix designs and editions in one order."}</p>
        {catalogStatus === "error" ? <p role="alert">{vi ? "Chưa tải được danh mục." : "Couldn’t load the catalogue."} <button type="button" onClick={() => window.location.reload()}>{vi ? "Tải lại" : "Reload"}</button></p>
          : catalogStatus === "ready" && !selected?.orderable ? <p role="alert">{vi ? "Phiên bản này tạm hết hàng." : "This edition is currently unavailable."}</p>
          : remaining <= 0 ? <p role="status">{vi ? "Giỏ hàng đã đủ số hộp tối đa cho phiên bản này." : "Your cart has reached the limit for this edition."}</p>
          : valid && qty > remaining ? <p role="alert">{vi ? `Bạn có thể thêm tối đa ${remaining} hộp của phiên bản này.` : `You can add up to ${remaining} more of this edition.`}</p>
          : feedback === "error" && <p role="alert">{vi ? "Chưa thêm được hộp. Vui lòng kiểm tra giỏ hàng." : "Couldn’t add this box. Please check your cart."}</p>}
        <div className={styles.checkout}>
          <div className={styles.subtotal} role="status">
            <span>{vi ? "Tạm tính" : "Subtotal"}</span><strong>{valid ? giftMoney((selected?.price ?? edition.price) * qty) : "—"}</strong>
          </div>
          <button type="button" className={styles.add} onClick={addGift}
            disabled={catalogStatus !== "ready" || !selected?.orderable || !valid || qty > remaining}>
            <ShoppingBag size={18} aria-hidden="true"/>{vi ? "Thêm vào giỏ hàng" : "Add to cart"}
          </button>
          {count > 0 && <div className={styles.inCart}>
            <span role="status">{feedback === "added" && cart[selected?.key] > 0 && <><Check size={16} aria-hidden="true"/>{vi ? "Đã thêm vào giỏ" : "Added to cart"}</>}</span>
            <button type="button" onClick={openCart}>{vi ? "Xem giỏ hàng" : "View cart"} ({count}) <ArrowRight size={16}/></button>
          </div>}
        </div>
        <div className={styles.help}>
          <small>{vi ? "Hình ảnh hộp minh hoạ" : "Illustrative box images"}</small>
          <a href={`tel:${EVENT_CONTACT.phone}`}><Phone size={15} aria-hidden="true"/>{EVENT_CONTACT.phoneLabel}</a>
        </div>
      </div>
    </section>
    <article className={experience.story} style={{ "--paper-ink": story.color }} data-box={box.id}>
      <img src={`/gifts/${box.id}-detail.webp`} alt={box.detailAlt[lang]} loading="lazy"/>
      <div>
        <span className={styles.label}>{vi ? "Chuyện hộp" : "The story of"} {box.name[lang]}</span>
        <h2>{story[lang].title}</h2>
        <p>{story[lang].story}</p>
        <button type="button" aria-haspopup="dialog" onClick={() => cardTrigger.current.click()}>
          {vi ? "Viết lời chúc trên thiệp điện tử" : "Write a personal digital card"} <ArrowRight size={17} aria-hidden="true"/>
        </button>
      </div>
    </article>
    <nav className={styles.more} aria-label={vi ? "Cửa hàng" : "Shop"}>
      <Link href={`/shop?lang=${lang}`}><ArrowLeft size={16}/>{vi ? "Cửa hàng trà" : "Tea shop"}</Link>
      <Link href={`/shop?lang=${lang}#tea-bundles`}>{vi ? "Mua bộ trà không kèm hộp" : "Buy unboxed tea sets"}<ArrowRight size={16}/></Link>
    </nav>
  </div>;
}
