import { CONTACT } from "@/lib/trade-promotion";
import { PageHero, WorkProcess } from "../sections";
import CooperationRequest from "./CooperationRequest";
import styles from "../portal.module.css";

export const metadata = { title: "Đề nghị làm việc", description: "Gửi đề nghị làm việc, đón đoàn công tác hoặc trao đổi chương trình hợp tác với Trà Hoàng Long.", alternates: { canonical: "https://www.hoanglongtra.com/xuc-tien/lien-he" } };

export default async function ContactPage({ searchParams }) {
  const topic = (await searchParams)?.["chu-de"];
  return <main>
    <PageHero eyebrow="Liên hệ hợp tác" title="Đề nghị làm việc"
      lead="Gửi nội dung, thành phần và thời gian dự kiến. Hoàng Long phản hồi trong giờ làm việc và chuẩn bị tài liệu phù hợp cho buổi làm việc."/>
    <section className={styles.contactGrid}>
      <CooperationRequest initialTopic={typeof topic === "string" ? topic.slice(0, 80) : ""}/>
      <aside className={styles.contactCard} aria-label="Thông tin liên hệ trực tiếp">
        <h2>Liên hệ trực tiếp</h2>
        <dl>
          <div><dt>Điện thoại</dt><dd><a href={`tel:${CONTACT.phone}`}>{CONTACT.phoneLabel}</a></dd></div>
          <div><dt>Zalo</dt><dd><a href={CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer">Nhắn Zalo Hoàng Long</a></dd></div>
          <div><dt>Văn phòng & phòng trà</dt><dd>{CONTACT.address}</dd></div>
          <div><dt>Nhà máy</dt><dd>Km117, Tân Lập, Tuyên Quang</dd></div>
          <div><dt>Giờ làm việc</dt><dd>{CONTACT.hours}</dd></div>
        </dl>
        <a className={styles.secondary} href="/events/hoang-long.vcf" download>Lưu danh bạ (vCard)</a>
      </aside>
    </section>
    <WorkProcess/>
  </main>;
}
