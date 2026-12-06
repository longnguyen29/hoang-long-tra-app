import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { COMPANY } from "@/lib/trade-promotion";
import { TEA_INDUSTRY_NEWS } from "@/lib/tea-industry-news";
import { Audiences, ClosingCall, CompanyFacts, Goals, NationalFigures, ProgrammeCards, RegionIndex, SectionHead, ShanTuyet, ValueGap } from "./sections";
import styles from "./portal.module.css";

export const metadata = { title: { absolute: "Trà Việt · Cổng hợp tác & xúc tiến | Trà Hoàng Long" }, alternates: { canonical: "https://www.hoanglongtra.com/xuc-tien" } };

const jsonLd = {
  "@context": "https://schema.org", "@type": "Organization",
  name: "Công ty TNHH Thương Mại Trà Hoàng Long", alternateName: ["Trà Hoàng Long", "House of Hoang Long"],
  url: "https://www.hoanglongtra.com/xuc-tien", foundingDate: "1995", taxID: "0110818609",
  address: { "@type": "PostalAddress", streetAddress: "36B Quốc lộ 2", addressLocality: "Sóc Sơn", addressRegion: "Hà Nội", addressCountry: "VN" },
  telephone: "+84903333841", knowsAbout: ["Chè Shan Tuyết", "Hà Giang", "Trà Việt Nam", "Xuất khẩu chè"],
};

export default function PortalHome() {
  return <main>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}/>
    <section className={styles.hero}>
      <picture><source media="(max-width: 700px)" srcSet="/hero-study/tea-still-life-small.webp"/><img className={styles.heroImage} src="/hero-study/tea-still-life-large.webp" alt="" width="1672" height="941" fetchPriority="high"/></picture>
      <div className={styles.heroShade}/>
      <div className={styles.heroInner}>
        <p className={styles.eyebrow}>Cổng hợp tác &amp; xúc tiến · Trà Hoàng Long · Từ năm {COMPANY.since}</p>
        <h1>Trà Việt Nam.<br/><em>Từ di sản vùng cao<br/>đến bàn trà thế giới.</em></h1>
        <p className={styles.heroLead}>Nơi chính quyền địa phương, cơ quan xúc tiến, hiệp hội, nhà đầu tư và đối tác quốc tế cùng doanh nghiệp làm trà kết nối vùng nguyên liệu, công nghệ chế biến và thị trường — để cây chè Shan Tuyết Hà Giang và trà Việt có vị thế xứng tầm.</p>
        <div className={styles.heroActions}>
          <Link href="/xuc-tien/hop-tac" className={styles.primary}>Chương trình hợp tác<ArrowRight aria-hidden="true"/></Link>
          <Link href="/xuc-tien/lien-he" className={styles.ghost}>Đề nghị làm việc</Link>
        </div>
      </div>
      <p className={styles.heroMotto}>“{COMPANY.slogan}”</p>
    </section>

    <NationalFigures/>
    <Goals/>
    <section className={styles.band} aria-labelledby="ban-do-vung-che">
      <SectionHead eyebrow="Bản đồ ngành chè" title="Những vùng chè làm nên trà Việt" id="ban-do-vung-che">
        <p>Từ cao nguyên đá phía Bắc đến cao nguyên Lâm Đồng, mỗi vùng mang một bản sắc sản phẩm riêng. Tên tỉnh theo đơn vị hành chính sau sắp xếp năm 2025.</p>
        <Link className={styles.inlineCta} href="/xuc-tien/vung-che">Toàn bộ vùng chè<ArrowRight aria-hidden="true"/></Link>
      </SectionHead>
      <RegionIndex limit={4}/>
    </section>
    <ShanTuyet/>
    <ValueGap/>
    <section className={styles.bandDark} aria-labelledby="chuong-trinh">
      <SectionHead eyebrow="Đề xuất hợp tác" title="Sáu chương trình để cùng nâng tầm trà Việt" id="chuong-trinh">
        <p>Mỗi chương trình ghi rõ phần doanh nghiệp đóng góp và phần đề nghị địa phương, cơ quan, đối tác phối hợp. Đây là đề xuất mở để cùng xây dựng.</p>
      </SectionHead>
      <ProgrammeCards/>
    </section>
    <Audiences/>
    <section className={styles.split} aria-labelledby="doanh-nghiep">
      <figure className={styles.splitImage}><img src="/landing/3.jpg" alt="Dây chuyền chế biến trà tại nhà máy Hoàng Long" loading="lazy" decoding="async"/><figcaption>Nhà máy Hoàng Long · công nghệ chế biến Nhật Bản</figcaption></figure>
      <div className={styles.splitText}>
        <p className={styles.eyebrow}>Doanh nghiệp đầu mối</p>
        <h2 id="doanh-nghiep">{COMPANY.tagline}</h2>
        <p>Trà Hoàng Long tiếp nối nghề trà gia đình từ năm 1995, lấy Shan Tuyết Hà Giang làm nguồn cội, chế biến tại nhà máy Tân Lập và giao dịch tại Sóc Sơn, Hà Nội. Doanh nghiệp phục vụ đồng thời thị trường bán sỉ trong nước, xuất khẩu và bán lẻ.</p>
        <CompanyFacts/>
        <Link className={styles.inlineCta} href="/xuc-tien/nang-luc">Hồ sơ năng lực đầy đủ<ArrowRight aria-hidden="true"/></Link>
      </div>
    </section>
    <section className={styles.band} aria-labelledby="tin-nganh">
      <SectionHead eyebrow="Chuyển động ngành" title="Tin tuyển chọn" id="tin-nganh">
        <Link className={styles.inlineCta} href="/xuc-tien/tu-lieu">Số liệu &amp; tư liệu<ArrowRight aria-hidden="true"/></Link>
      </SectionHead>
      <ul className={styles.news}>{TEA_INDUSTRY_NEWS.map(item => <li key={item.id}>
        <p><span>{item.category.vi}</span><time dateTime={item.date}>{item.dateLabel.vi}</time></p>
        <h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title.vi}</a></h3>
        <p>{item.summary.vi}</p><small>{item.source}</small>
      </li>)}</ul>
    </section>
    <ClosingCall/>
  </main>;
}
