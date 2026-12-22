"use client";

import { useRef, useState } from "react";
import { ArrowRight, Columns2, X } from "lucide-react";
import { GIFT_BOXES, GIFT_TIERS, giftMoney, giftProductId } from "@/lib/gift-boxes";
import { GIFT_STORIES } from "@/lib/gift-stories";
import styles from "./GiftExperience.module.css";

export default function GiftGuide({ lang, options, ready, onChoose }) {
  const vi = lang === "vi";
  const dialog = useRef(null);
  const [limit, setLimit] = useState(0);
  const title = vi ? "So sánh 4 hộp" : "Compare boxes";
  const choices = GIFT_BOXES.map(box => ({
    box,
    editions: GIFT_TIERS.map(tier => {
      const option = options.get(giftProductId(box, tier));
      return { tier, price: option?.price ?? box[tier.id].price, unavailable: ready && !option?.orderable };
    }).filter(({ price }) => !limit || price <= limit),
  })).filter(({ editions }) => editions.length);

  return <>
    <button type="button" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
      <Columns2 size={17} aria-hidden="true"/>{title}
    </button>
    <dialog className={styles.dialog} ref={dialog} aria-label={title}>
      <header>
        <h2>{title}</h2>
        <button type="button" aria-label={vi ? "Đóng so sánh" : "Close comparison"} onClick={() => dialog.current.close()}><X/></button>
      </header>
      <div className={styles.budget}>
        <label htmlFor="gift-limit">{vi ? "Ngân sách mỗi hộp" : "Budget per box"}</label>
        <select id="gift-limit" value={limit} onChange={event => setLimit(Number(event.target.value))}>
          <option value={0}>{vi ? "Mọi mức giá" : "Any budget"}</option>
          {[500000, 850000, 1000000, 1500000, 2500000, 3000000].map(price =>
            <option key={price} value={price}>{vi ? "Đến " : "Up to "}{giftMoney(price)}</option>)}
        </select>
      </div>
      <div className={styles.choices}>
        {choices.map(({ box, editions }) => <section key={box.id}>
          <div className={styles.intro}>
            <img src={`/gifts/${box.id}.webp`} alt=""/>
            <div><h3>{box.name[lang]}</h3><span>{GIFT_STORIES[box.id][lang].recipient}</span></div>
          </div>
          <p>{box.detail[lang]} · {box.pack[lang]}</p>
          {editions.map(({ tier, price, unavailable }) =>
            <button type="button" key={tier.id} disabled={unavailable}
              aria-label={`${box.name[lang]} · ${tier[lang]} · ${giftMoney(price)} · ${box[tier.id].tea[lang]}`}
              onClick={() => { dialog.current.close(); onChoose(box, tier); }}>
              <strong>{tier[lang]}</strong>
              <b>{giftMoney(price)}</b>
              <ArrowRight size={16} aria-hidden="true"/>
              <span>{box[tier.id].tea[lang]}{unavailable && (vi ? " · Tạm hết" : " · Unavailable")}</span>
            </button>)}
        </section>)}
        {!choices.length && <p>{vi ? "Chưa có hộp trong mức giá này." : "No boxes within this budget."}</p>}
      </div>
    </dialog>
  </>;
}
