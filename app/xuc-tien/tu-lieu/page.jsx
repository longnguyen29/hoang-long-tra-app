import { TEA_INDUSTRY_NEWS, NEWS_REVIEWED } from "@/lib/tea-industry-news";
import { ClosingCall, DocumentList, Goals, NationalFigures, PageHero, SectionHead, Source, ValueGap } from "../sections";
import styles from "../portal.module.css";

export const metadata = { title: "Số liệu & tư liệu", description: "Số liệu ngành chè Việt Nam có trích nguồn, định hướng đến 2030, tin tuyển chọn và hồ sơ doanh nghiệp Trà Hoàng Long.", alternates: { canonical: "https://www.hoanglongtra.com/xuc-tien/tu-lieu" } };

export default function ResourcesPage() {
  return <main>
    <PageHero eyebrow="Trung tâm tư liệu" title="Số liệu & tư liệu"
      lead="Số liệu ngành được trích từ cơ quan nhà nước và báo chí chính thống, ghi rõ nguồn và thời điểm. Phục vụ nghiên cứu, xây dựng đề án và chuẩn bị làm việc."/>
    <NationalFigures/>
    <Goals/>
    <ValueGap/>
    <section className={styles.band} aria-labelledby="tin-tuyen-chon">
      <SectionHead eyebrow={`Biên tập ngày ${NEWS_REVIEWED.split("-").reverse().join(".")}`} title="Tin tuyển chọn" id="tin-tuyen-chon">
        <p>Tổng hợp nguồn bên ngoài; không phải thông cáo, thành tích hay xác nhận hợp tác của Hoàng Long.</p>
      </SectionHead>
      <ul className={styles.news}>{TEA_INDUSTRY_NEWS.map(item => <li key={item.id}>
        <p><span>{item.category.vi}</span><time dateTime={item.date}>{item.dateLabel.vi}</time></p>
        <h3>{item.title.vi}</h3><p>{item.summary.vi}</p><p className={styles.context}>{item.context.vi}</p>
        <Source label={item.source} url={item.url}/>
      </li>)}</ul>
    </section>
    <section className={styles.band} aria-labelledby="ho-so">
      <SectionHead eyebrow="Hồ sơ doanh nghiệp" title="Tài liệu tải về" id="ho-so"/>
      <DocumentList/>
    </section>
    <ClosingCall/>
  </main>;
}
