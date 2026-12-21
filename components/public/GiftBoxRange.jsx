import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { GIFT_BOXES } from "@/lib/gift-boxes";
import styles from "./GiftBoxes.module.css";

export default function GiftBoxRange({ lang = "vi" }) {
  const vi = lang === "vi";
  return <section className={styles.range} id="hop-qua" aria-labelledby="gift-title" data-no-translate>
    <header>
      <div>
        <span className={styles.label}>{vi ? "Quà tặng Hoàng Long" : "Gifts from Hoàng Long"}</span>
        <h2 id="gift-title">{vi ? "Hộp quà trà" : "Tea gift boxes"}</h2>
      </div>
      <p>{vi ? "Ba mẫu hộp minh hoạ. Chọn một mẫu để xem cặp trà gợi ý và hỏi giá theo số lượng." : "Three box concepts. Choose a design to explore the tea pairing and request a quote."}</p>
    </header>
    <div className={styles.gallery}>
      {GIFT_BOXES.map(box => <Link key={box.id} href={`/shop/hop-qua?box=${box.id}&lang=${lang}`}>
        <img src={`/gifts/${box.id}.webp`} alt={box.alt[lang]} loading="lazy" decoding="async"/>
        <div>
          <strong>{box.name[lang]}</strong>
          <span>{box.teas[lang]}</span>
          <ArrowUpRight aria-hidden="true"/>
        </div>
      </Link>)}
    </div>
  </section>;
}
