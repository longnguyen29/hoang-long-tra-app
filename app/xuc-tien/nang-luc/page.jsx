import Image from "next/image";
import { COMPANY } from "@/lib/trade-promotion";
import { ClosingCall, CompanyFacts, DocumentList, PageHero, SectionHead } from "../sections";
import styles from "../portal.module.css";

export const metadata = { title: "Năng lực doanh nghiệp", description: "Hồ sơ năng lực Trà Hoàng Long: nền tảng từ 1995, nhà máy chế biến Tân Lập, văn phòng và phòng trà Sóc Sơn, bốn dòng trà xuất khẩu, kênh thương mại và tài liệu tải về.", alternates: { canonical: "https://www.hoanglongtra.com/xuc-tien/nang-luc" } };

export default function CapabilityPage() {
  return <main>
    <PageHero eyebrow={`${COMPANY.english} · từ năm ${COMPANY.since}`} title="Năng lực doanh nghiệp" image="/landing/3.jpg"
      lead={`${COMPANY.legal.name}. Trà Cổ Hà Giang – Công Nghệ Nhật Bản: gìn giữ nguồn cội Shan Tuyết, chuẩn hóa chế biến theo lô và mở rộng thị trường cho trà Việt.`}>
      <CompanyFacts/>
    </PageHero>
    <section className={styles.band} aria-labelledby="co-so">
      <SectionHead eyebrow="Cơ sở & vùng nguyên liệu" title="Ba điểm tựa sản xuất" id="co-so"/>
      <ol className={styles.sites}>{COMPANY.sites.map((site, index) => <li key={site.title}><span>{String(index + 1).padStart(2, "0")}</span><h3>{site.title}</h3><p className={styles.place}>{site.place}</p><p>{site.body}</p></li>)}</ol>
    </section>
    <section className={styles.bandDark} aria-labelledby="dong-tra">
      <SectionHead eyebrow="Danh mục xuất khẩu" title="Bốn dòng trà chủ lực" id="dong-tra">
        <p>Cung ứng dạng trà khô rời; phẩm cấp, quy cách và điều kiện giao hàng xác nhận theo mẫu và từng đơn.</p>
      </SectionHead>
      <ul className={styles.lines}>{COMPANY.lines.map(line => <li key={line.title}>
        <div className={styles.lineImage}><Image src={line.image} alt={line.title} fill sizes="(max-width: 700px) 50vw, 25vw"/></div>
        <h3>{line.title}</h3><p>{line.body}</p>
      </li>)}</ul>
    </section>
    <section className={styles.band} aria-labelledby="kenh">
      <SectionHead eyebrow="Thị trường" title="Bốn kênh thương mại" id="kenh"/>
      <ul className={styles.audiences}>{COMPANY.channels.map(([title, body]) => <li key={title}><h3>{title}</h3><p>{body}</p></li>)}</ul>
    </section>
    <section className={styles.band} aria-labelledby="tai-lieu">
      <SectionHead eyebrow="Tài liệu" title="Hồ sơ tải về" id="tai-lieu"><p>Bản PDF phát hành theo ngày ghi trên tài liệu. Số liệu năng lực do doanh nghiệp công bố; điều kiện thương mại xác nhận theo từng giao dịch.</p></SectionHead>
      <DocumentList/>
    </section>
    <ClosingCall/>
  </main>;
}
