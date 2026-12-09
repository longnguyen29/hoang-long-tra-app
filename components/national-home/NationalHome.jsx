import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import PublicSiteHeader from "@/components/public/PublicSiteHeader";
import PolicyLinks from "@/components/PolicyLinks";
import { TEA_REGIONS, CONTACT, COMPANY } from "@/lib/trade-promotion";
import {
  HOME_HERO, HOME_FIGURES, ORIGIN, TIMELINE, CULTURE, VALUE_CHALLENGE,
  AUDIENCE_DOORS, HOUSE_ROLE, HOME_SOURCES, HOME_REVIEWED,
} from "@/lib/national-home";
import styles from "./national.module.css";

function Cite({ source }) {
  if (!source) return null;
  return <a className={styles.cite} href={source.url} target="_blank" rel="noopener noreferrer">Nguồn: {source.label}</a>;
}

// National homepage. Server-rendered: everything here is static, sourced copy.
export default function NationalHome() {
  return <div className={styles.page}>
    <PublicSiteHeader/>
    <main>
      <section className={styles.hero} aria-labelledby="home-title">
        <picture>
          <source media="(max-width: 700px)" srcSet="/hero-study/tea-still-life-small.webp"/>
          <img className={styles.heroImage} src="/hero-study/tea-still-life-large.webp" alt="" width="1672" height="941" fetchPriority="high"/>
        </picture>
        <div className={styles.heroShade}/>
        <div className={styles.heroInner}>
          <p className={styles.eyebrow}>{HOME_HERO.eyebrow}</p>
          <h1 id="home-title">{HOME_HERO.title}<br/><em>{HOME_HERO.titleEm}</em></h1>
          <p className={styles.heroLead}>{HOME_HERO.lead}</p>
          <div className={styles.heroActions}>
            <Link className={styles.primary} href="/xuc-tien">Cổng hợp tác &amp; xúc tiến <ArrowRight aria-hidden="true"/></Link>
            <a className={styles.secondary} href="#loi-vao">Báo giá · mẫu thử · mua lẻ</a>
          </div>
          <p className={styles.heroContact}>Hotline <a href={`tel:${CONTACT.phone}`}>{CONTACT.phoneLabel}</a> · <a href={CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer">Zalo</a> · {CONTACT.hours}</p>
          <p className={styles.heroNote}>{HOME_HERO.note}</p>
        </div>
      </section>

      <section id="loi-vao" className={styles.doors} aria-labelledby="doors-title">
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>Bạn cần gì?</p>
          <h2 id="doors-title">Chọn đúng lối vào,<br/><em>đi thẳng tới thông tin cần.</em></h2>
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
        <Link href="/thuong-hieu">Nhà làm trà Hoàng Long</Link>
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
