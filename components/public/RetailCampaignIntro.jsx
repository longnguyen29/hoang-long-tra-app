"use client";

import Link from "next/link";
import { useState } from "react";
import { PackageCheck, ReceiptText, MessageCircle } from "lucide-react";
import { retailOptions, retailProductFacts, retailProductHref } from "@/lib/retail-catalog";
import styles from "./RetailCampaignIntro.module.css";

const featured = ["hong-tra-shan-mat", "luc-tra-shan-mv4nnv9p", "luc-tra-ngoc-lan", "bach-mau-don", "tra-gao-sen-3-lan"];

function TeaPhoto({ product, locale }) {
  const [failed, setFailed] = useState(false);
  const name = retailProductFacts(product, locale).name;
  return <Link className={styles.tea} href={retailProductHref(product.id, locale)}>
    {failed ? <span className={styles.placeholder}>{name}</span> : <img src={product.photoUrl} alt={name} width="240" height="240" decoding="async" onError={() => setFailed(true)} style={{objectPosition: product.photoPosition || "center"}} />}
    <strong>{name}</strong>
  </Link>;
}

export default function RetailCampaignIntro({ products, locale }) {
  const vi = locale !== "en";
  const teas = featured.map(id => products.find(p => p.id === id)).filter(p => p?.photoUrl && retailOptions(p).some(o => o.orderable)).slice(0, 3);
  return <section className={styles.section} aria-label={vi ? "Chọn trà và mua hàng" : "Explore tea and shop"}>
    {teas.length > 0 && <div className={styles.teas}>{teas.map(product => <TeaPhoto key={product.id + ":" + product.photoUrl} product={product} locale={locale}/>)}</div>}
    <div className={styles.assurance}>
      <span><ReceiptText size={18} aria-hidden="true"/>{vi ? "Giá rõ theo quy cách" : "Clear pack pricing"}</span>
      <Link href="/shipping"><PackageCheck size={18} aria-hidden="true"/>{vi ? "Xác nhận phí giao trước khi trả tiền" : "Delivery cost confirmed before payment"}</Link>
      <Link href="/returns"><MessageCircle size={18} aria-hidden="true"/>{vi ? "Hỗ trợ khi hàng có vấn đề" : "Help with order issues"}</Link>
    </div>
    <p className={styles.note}>{vi ? "Mua ngay mở bước đặt hàng với các sản phẩm trong giỏ. Kiểm tra tổng tiền và thông tin nhận hàng trước khi gửi đơn." : "Buy now opens checkout with the items in your cart. Review the total and delivery details before submitting."}</p>
  </section>;
}
