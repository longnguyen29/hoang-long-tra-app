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

export function RetailCampaignFAQ({ locale }) {
  const vi = locale !== "en";
  const questions = vi ? [
    ["Bao lâu thì nhận được trà?", "Hàng có sẵn dự kiến chuẩn bị trong 1–2 ngày làm việc sau khi xác nhận đủ thông tin và điều kiện thanh toán. Giao nội địa thường dự kiến 2–5 ngày làm việc sau bàn giao; vùng xa 3–7 ngày.", "/shipping"],
    ["Phí vận chuyển tính thế nào?", "Đơn đủ 5 kg trà có khối lượng xác định được miễn phí giao tiêu chuẩn trong nước. Các đơn khác được báo phí theo địa chỉ, trọng lượng và hình thức giao trước khi thanh toán.", "/shipping"],
    ["Có thanh toán khi nhận hàng không?", "Bạn có thể chọn tiền mặt hoặc chuyển khoản QR. Hoàng Long xác nhận phương thức thu hộ khi giao hoặc nhận tại kho theo từng đơn.", "/shipping"],
    ["Nếu giao sai hoặc trà có vấn đề thì sao?", "Hoàng Long hỗ trợ xử lý hàng giao sai, thiếu hoặc có lỗi theo chính sách đổi trả. Bạn nên báo sớm và giữ nhãn lô, bao bì nếu còn.", "/returns"],
  ] : [
    ["When will my tea arrive?", "In-stock items are normally prepared in 1–2 business days after order and payment terms are confirmed. Domestic delivery is estimated at 2–5 business days after dispatch, or 3–7 for remote areas.", "/shipping"],
    ["How much is delivery?", "Orders with at least 5 kg of tea of known weight qualify for free standard domestic delivery. Other delivery charges are confirmed before payment.", "/shipping"],
    ["Can I pay on delivery?", "Choose cash or QR transfer. Cash collection on delivery or at the warehouse is confirmed for each order.", "/shipping"],
    ["What if an item is wrong or faulty?", "Hoàng Long helps resolve incorrect, missing or faulty goods under its returns policy. Report promptly and keep packaging and batch labels if available.", "/returns"],
  ];
  return <section className={styles.faq}><h2>{vi ? "Câu hỏi trước khi đặt trà" : "Before ordering"}</h2>
    {questions.map(([question,answer,href]) => <details key={question}><summary>{question}</summary><p>{answer}</p><Link href={href}>{vi ? "Xem chính sách" : "Read policy"}</Link></details>)}
  </section>;
}
