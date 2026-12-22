import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { GIFT_BOXES, giftPriceLabel } from "@/lib/gift-boxes";
import styles from "./GiftBoxes.module.css";

export default function GiftBoxRange({ lang = "vi" }) {
  const vi = lang === "vi";
  return <section className={styles.range} id="hop-qua" aria-labelledby="gift-title" data-no-translate>
    <header>
      <div>
        <span className={styles.label}>{vi ? "Quà tặng Hoàng Long" : "Gifts from Hoàng Long"}</span>
        <h2 id="gift-title">{vi ? "Hộp quà trà" : "Tea gift boxes"}</h2>
      </div>
      <p>{vi ? "Giá dự kiến đã gồm hộp và trà. Chọn mẫu hộp để xem quy cách và phối trà theo ý bạn." : "Estimates include the box and tea. Choose a design to see what’s inside and pick your teas."}</p>
    </header>
    <div className={styles.gallery}>
      {GIFT_BOXES.map(box => <Link data-box={box.id} key={box.id} href={`/shop/hop-qua?box=${box.id}&lang=${lang}`}>
        <img src={`/gifts/${box.id}.webp`} alt={box.alt[lang]} loading="lazy" decoding="async"/>
        <div>
          <strong>{box.name[lang]}</strong>
          <span>{box.detail[lang]}</span>
          <b>{giftPriceLabel(box, 1)}</b>
          <ArrowUpRight aria-hidden="true"/>
        </div>
      </Link>)}
    </div>
  </section>;
}
