import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { GIFT_BOXES, findGiftSet, giftEstimate } from "@/lib/gift-boxes";
import styles from "./GiftBoxes.module.css";

export default function GiftBoxRange({ lang = "vi" }) {
  const vi = lang === "vi";
  const featured = GIFT_BOXES.map(box => findGiftSet(box.id)).sort((a, b) => a.box.shell - b.box.shell);
  return <section className={styles.range} id="hop-qua" aria-labelledby="gift-title" data-no-translate>
    <header>
      <div>
        <span className={styles.label}>{vi ? "Quà tặng Hoàng Long" : "Gifts from Hoàng Long"}</span>
        <h2 id="gift-title">{vi ? "Hộp quà trà" : "Tea gift boxes"}</h2>
      </div>
      <p>{vi ? "Bốn mẫu hộp, năm gợi ý theo ngân sách. Chọn một bộ quà rồi đổi trà theo gu người nhận." : "Four designs, five suggested gifts. Pick a set, then choose a tea to suit the recipient."}</p>
    </header>
    <div className={styles.gallery}>
      {featured.map(set => {
        const { box } = set;
        return <Link data-box={box.id} key={box.id} href={`/shop/hop-qua?box=${box.id}&lang=${lang}`}>
          <img src={`/gifts/${box.id}.webp`} alt={box.alt[lang]} loading="lazy" decoding="async"/>
          <div>
            <strong>{box.name[lang]}</strong>
            <span>{set.tea.name[lang]}</span>
            <b>{giftEstimate(set, set.tea, 1, lang).unit}</b>
            <ArrowUpRight aria-hidden="true"/>
          </div>
        </Link>;
      })}
    </div>
  </section>;
}
