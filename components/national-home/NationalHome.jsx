import Link from "next/link";
import GiftBoxRange from "@/components/public/GiftBoxRange";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import PublicSiteHeader from "@/components/public/PublicSiteHeader";
import PolicyLinks from "@/components/PolicyLinks";
import { TEA_REGIONS, CONTACT, COMPANY } from "@/lib/trade-promotion";
import {
  HOME_FIGURES, ORIGIN, TIMELINE, CULTURE, VALUE_CHALLENGE,
  AUDIENCE_DOORS, HOUSE_ROLE, HOME_SOURCES, HOME_REVIEWED,
} from "@/lib/national-home";
import { tradeEnquiryHref } from "@/lib/trade-catalog";
import { SIGNATURE_TEAS } from "@/lib/signature-teas";
import honey from "./honey.module.css";
import styles from "./national.module.css";

function Cite({ source }) {
  if (!source) return null;
  return <a className={styles.cite} href={source.url} target="_blank" rel="noopener noreferrer">Nguồn: {source.label}</a>;
}

export default function NationalHome() {
  return <div className={[styles.page, honey.home].join(" ")}>
    <PublicSiteHeader/>
    <main>
      <section className={honey.hero} aria-labelledby="home-title">
        <div className={honey.copy}>
          <b>Trà Shan Tuyết · Hà Giang</b>
          <h1 id="home-title">Trà nguyên liệu<br/>cho pha chế</h1>
          <p>Từ xưởng Trà Hoàng Long đến quầy pha chế của bạn.</p>
          <div className={honey.actions}>
            <Link href="/cho-quan">Xem bộ mẫu cho quán <ArrowRight size={18}/></Link>
            <a href="#tra-pha-che">Xem các dòng trà ↓</a>
          </div>
        </div>
        <div className={honey.visual} role="img" aria-label="Minh họa Hồng Trà Mật và ly trà đá"/>
      </section>

      <section className={honey.range} id="tra-pha-che" aria-labelledby="range-title">
        <div className={honey.line}>
          <div><b className={honey.kicker}>Bộ tứ đặc trưng</b><h2 id="range-title">Trà cho quán</h2></div>
          <Link href={tradeEnquiryHref(null, "quote", "", "vi")}>Báo giá sỉ <ArrowUpRight size={18}/></Link>
        </div>
        {/* Signature block cards: only the photo is a tile; text sits open below it. */}
        <ol className={honey.signature} aria-label="Bốn dòng trà đặc trưng">
          {SIGNATURE_TEAS.map(tea => <li key={tea.id} style={{ "--accent": tea.accent }}>
            <figure className={honey.leaf}>
              <img src={tea.photo} alt={"Lá trà khô " + tea.name} loading="lazy" decoding="async" style={{ objectPosition: tea.position }}/>
              <figcaption aria-hidden="true"><b>{tea.no}</b><span>{tea.type}</span></figcaption>
            </figure>
            <h3>{tea.name}</h3>
            <p>{tea.note}</p>
            {tea.packs ? <p className={honey.packs}>Quy cách {tea.packs}</p> : null}
            <div className={honey.cardActions}>
              <Link href={tradeEnquiryHref(tea.id, "quote", "", "vi")} aria-label={"Báo giá " + tea.name}>Báo giá <ArrowUpRight size={17}/></Link>
              <Link href={tradeEnquiryHref(tea.id, "sample", "", "vi")} aria-label={"Hỏi mẫu " + tea.name}>Hỏi mẫu</Link>
            </div>
          </li>)}
        </ol>
        <div className={honey.line}>
          <Link href="/catalog">Danh mục cung ứng <ArrowRight size={18}/></Link>
          <Link href="/shop">Cửa hàng bán lẻ <ArrowRight size={18}/></Link>
        </div>
      </section>

      <GiftBoxRange/>

      <section className={honey.mill} aria-labelledby="mill-title">
        <img src="/landing/1.jpg" loading="lazy" alt="Cây trà trong thư viện ảnh Trà Hoàng Long"/>
        <div className={honey.copy}>
          <b>Nghề trà gia đình · Từ 1995</b>
          <h2 id="mill-title">Từ Hà Giang đến quầy pha chế</h2>
          <p>Gia đình chúng tôi chế biến trà tại nhà máy Tân Lập, Hà Giang. Hãy cho chúng tôi biết món bạn đang pha, lượng trà mỗi tháng và quy cách đóng gói để cùng chọn mẫu phù hợp.</p>
          <dl className={honey.facts} aria-label="Thông tin doanh nghiệp công bố">
            <div><dt>1995</dt><dd>Năm khởi nghề</dd></div>
            <div><dt>EXW</dt><dd>Giá tại nhà máy</dd></div>
            <div><dt>2</dt><dd>Nhà máy &amp; phòng trà</dd></div>
          </dl>
          <div className={honey.actions}>
            <Link href="/xuc-tien/nang-luc">Năng lực sản xuất <ArrowRight size={18}/></Link>
            <Link href="/company#contact">Trao đổi gia công</Link>
            <Link href="/story">Chuyện trà Shan Tuyết</Link>
          </div>
        </div>
      </section>
      <div className={honey.contact}>
        <a href={`tel:${CONTACT.phone}`}>Hotline {CONTACT.phoneLabel}</a>
        <a href={CONTACT.zaloUrl}>Zalo</a>
        <span>{CONTACT.hours}</span>
        <Link href="/xuc-tien">Cổng hợp tác &amp; xúc tiến</Link>
      </div>

      <section id="loi-vao" className={styles.doors} aria-labelledby="doors-title">
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>Bạn cần gì?</p>
          <h2 id="doors-title">Hợp tác cùng Hoàng Long</h2>
        </header>
        <div className={styles.doorGrid}>
          {AUDIENCE_DOORS.map(door => <Link key={door.id} href={door.href} className={styles.door} data-primary={door.primary || undefined}>
            <span className={styles.doorKicker}>{door.kicker}</span>
            <strong>{door.title}</strong>
            <span>{door.body}</span>
            <ArrowUpRight className={styles.doorArrow} aria-hidden="true"/>
          </Link>)}
        </div>
      </section>

      <section className={styles.figures} aria-label="Vị thế của trà Việt Nam">
        {HOME_FIGURES.map(figure => <div key={figure.label} className={styles.figure}>
          <strong>{figure.value}</strong>
          <span>{figure.label}</span>
          <Cite source={figure.source}/>
        </div>)}
      </section>

      <section className={styles.origin} aria-labelledby="origin-title">
        <figure className={styles.originImage}>
          <img src="/landing/1.jpg" alt="Cây chè Shan Tuyết cổ thụ trên núi Hà Giang" width="900" height="1600" loading="lazy" decoding="async"/>
          <figcaption>Chè Shan Tuyết cổ thụ · vùng cao Hà Giang</figcaption>
        </figure>
        <div className={styles.originText}>
          <p className={styles.eyebrow}>{ORIGIN.eyebrow}</p>
          <h2 id="origin-title">{ORIGIN.title}<br/><em>{ORIGIN.titleEm}</em></h2>
          {ORIGIN.body.map(paragraph => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
          <p className={styles.citeRow}>{ORIGIN.sources.map(source => <Cite key={source.url} source={source}/>)}</p>
        </div>
      </section>

      <section id="lich-su" className={styles.timeline} aria-labelledby="timeline-title">
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>Lịch sử</p>
          <h2 id="timeline-title">Hành trình của cây chè<br/><em>trên đất Việt.</em></h2>
        </header>
        <ol className={styles.timelineList}>
          {TIMELINE.map(item => <li key={item.year} data-company={item.company || undefined}>
            <span className={styles.year}>{item.year}</span>
            <div>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              {item.company ? <span className={styles.cite}>Thông tin do doanh nghiệp công bố</span> : <Cite source={item.source}/>}
            </div>
          </li>)}
        </ol>
      </section>

      <section className={styles.culture} aria-labelledby="culture-title">
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>Văn hóa</p>
          <h2 id="culture-title">Chén trà — cách người Việt<br/><em>đón khách và giữ nếp nhà.</em></h2>
        </header>
        <div className={styles.cultureGrid}>
          {CULTURE.map(item => <article key={item.title}>
            <span className={styles.ink} aria-hidden="true">{item.no}</span>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
            <Cite source={item.source}/>
          </article>)}
        </div>
      </section>

      <section className={styles.regions} aria-labelledby="regions-title">
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>Bản đồ vùng chè</p>
          <h2 id="regions-title">Từ núi cao phía Bắc<br/><em>đến cao nguyên Lâm Đồng.</em></h2>
        </header>
        <ul className={styles.regionList}>
          {TEA_REGIONS.map(region => <li key={region.id}>
            <b>{region.province}</b>
            <span>{region.signature}</span>
            <small>{region.figure}</small>
          </li>)}
        </ul>
        <Link className={styles.textLink} href="/xuc-tien/vung-che">Chi tiết từng vùng chè, có nguồn số liệu <ArrowRight aria-hidden="true"/></Link>
      </section>

      <section className={styles.challenge} aria-labelledby="challenge-title">
        <div>
          <p className={styles.eyebrow}>{VALUE_CHALLENGE.eyebrow}</p>
          <h2 id="challenge-title">{VALUE_CHALLENGE.title}<br/><em>{VALUE_CHALLENGE.titleEm}</em></h2>
        </div>
        <div>
          <p>{VALUE_CHALLENGE.body}</p>
          <Cite source={VALUE_CHALLENGE.source}/>
          <Link className={styles.primary} href="/xuc-tien/hop-tac">Chương trình hợp tác đề xuất <ArrowRight aria-hidden="true"/></Link>
        </div>
      </section>


      <section className={styles.house} aria-labelledby="house-title">
        <div>
          <p className={styles.eyebrow}>{HOUSE_ROLE.eyebrow}</p>
          <h2 id="house-title">{HOUSE_ROLE.title}<br/><em>{HOUSE_ROLE.titleEm}</em></h2>
          <p>{HOUSE_ROLE.body}</p>
          <Link className={styles.textLink} href={HOUSE_ROLE.href}>{HOUSE_ROLE.cta} <ArrowRight aria-hidden="true"/></Link>
        </div>
      </section>

      <section className={styles.sources} aria-labelledby="sources-title">
        <details>
          <summary id="sources-title">Nguồn tư liệu ({HOME_SOURCES.length}) · rà soát ngày {HOME_REVIEWED.split("-").reverse().join("/")}</summary>
          <ol>{HOME_SOURCES.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a></li>)}</ol>
        </details>
      </section>
    </main>
    <footer className={styles.footer}>
      <div>
        <b>{COMPANY.legal.name}</b>
        <p>Mã số thuế {COMPANY.legal.taxNumber}</p>
        <p>{CONTACT.address}</p>
        <p><a href={`tel:${CONTACT.phone}`}>{CONTACT.phoneLabel}</a> · {CONTACT.hours}</p>
      </div>
      <nav aria-label="Lối vào theo đối tượng">
        {AUDIENCE_DOORS.map(door => <Link key={door.id} href={door.href}>{door.title}</Link>)}
        <Link href="/thuong-hieu">Trà Hoàng Long</Link>
      </nav>
      <div className={styles.footerUtility}>
        <Link href="/news">Bản tin ngành trà</Link>
        <Link href="/meet">Liên hệ</Link>
        <Link href="/privacy">Quyền riêng tư</Link>
        <PolicyLinks/>
      </div>
      <p className={styles.footerNote}>Số liệu quốc gia và tư liệu lịch sử được trích từ nguồn công khai có ghi rõ xuất xứ. Đây là trang của doanh nghiệp, không phải trang của cơ quan nhà nước.</p>
    </footer>
  </div>;
}
