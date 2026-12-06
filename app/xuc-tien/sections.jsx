import Link from "next/link";
import { ArrowRight, ArrowUpRight, Download } from "lucide-react";
import {
  NATIONAL_FIGURES, NATIONAL_GOALS, TEA_REGIONS, SHAN_TUYET, PROGRAMMES, AUDIENCES, WORK_PROCESS,
  COMPANY, DOCUMENTS, VALUE_GAP, PORTAL_REVIEWED,
} from "@/lib/trade-promotion";
import styles from "./portal.module.css";

const reviewed = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" })
  .format(new Date(PORTAL_REVIEWED + "T00:00:00Z"));

export function SectionHead({ eyebrow, title, children, id, as: Heading = "h2" }) {
  return <header className={styles.sectionHead}>
    <div><p className={styles.eyebrow}>{eyebrow}</p><Heading id={id}>{title}</Heading></div>
    {children && <div className={styles.sectionLead}>{children}</div>}
  </header>;
}

export function PageHero({ eyebrow, title, lead, image, children }) {
  return <section className={styles.pageHero} style={image ? { "--hero-image": `url(${image})` } : undefined}>
    <div className={styles.pageHeroInner}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h1>{title}</h1>
      {lead && <p className={styles.heroLead}>{lead}</p>}
      {children}
    </div>
  </section>;
}

export function Source({ label, url }) {
  return <a className={styles.source} href={url} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRight aria-hidden="true"/></a>;
}

export function NationalFigures() {
  return <section className={styles.band} aria-labelledby="so-lieu-nganh">
    <SectionHead eyebrow="Ngành chè Việt Nam · số liệu công khai" title="Một ngành hàng tầm quốc gia" id="so-lieu-nganh">
      <p>Chè là cây công nghiệp gắn với sinh kế của hàng trăm nghìn hộ dân vùng trung du, miền núi. Số liệu dưới đây được trích từ nguồn công khai, cập nhật ngày {reviewed}.</p>
    </SectionHead>
    <dl className={styles.figures}>
      {NATIONAL_FIGURES.map(item => <div key={item.unit}>
        <dt><strong>{item.value}</strong><span>{item.unit}</span></dt>
        <dd><p>{item.detail}</p><Source label={item.source} url={item.url}/></dd>
      </div>)}
    </dl>
  </section>;
}

export function Goals() {
  return <section className={styles.goals} aria-labelledby="dinh-huong-2030">
    <div className={styles.goalsInner}>
      <p className={styles.eyebrow}>Tầm nhìn chung</p>
      <h2 id="dinh-huong-2030">{NATIONAL_GOALS.title}</h2>
      <dl>{NATIONAL_GOALS.items.map(item => <div key={item.label}><dt>{item.label}</dt><dd><strong>{item.value}</strong><span>{item.note}</span></dd></div>)}</dl>
      <p className={styles.sources}>Nguồn: {NATIONAL_GOALS.sources.map((source, index) => <span key={source.url}>{index > 0 && " · "}<a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a></span>)}</p>
    </div>
  </section>;
}

export function ValueGap() {
  return <section className={styles.band} aria-labelledby="bai-toan-gia-tri">
    <SectionHead eyebrow="Thách thức & cơ hội" title={VALUE_GAP.title} id="bai-toan-gia-tri"><p>{VALUE_GAP.body}</p></SectionHead>
    <ol className={styles.pillars}>{VALUE_GAP.points.map(([title, body], index) => <li key={title}><span>{String(index + 1).padStart(2, "0")}</span><h3>{title}</h3><p>{body}</p></li>)}</ol>
    <Source label={VALUE_GAP.source.label} url={VALUE_GAP.source.url}/>
  </section>;
}

export function RegionIndex({ limit }) {
  const regions = limit ? TEA_REGIONS.slice(0, limit) : TEA_REGIONS;
  return <ol className={styles.regions}>
    {regions.map((region, index) => <li key={region.id} id={region.id} data-home={region.home || undefined}>
      <span className={styles.regionNo}>{String(index + 1).padStart(2, "0")}</span>
      <div className={styles.regionName}>
        <p>{region.zone}</p>
        <h3>{region.province}</h3>
        {region.former && <small>{region.former}</small>}
        {region.home && <p className={styles.homeBadge}>Vùng nguyên liệu Hoàng Long</p>}
      </div>
      <p className={styles.regionSignature}>{region.signature}</p>
      <div className={styles.regionFigure}><strong>{region.figure}</strong><span>{region.figureNote}</span><Source label={region.source} url={region.url}/></div>
    </li>)}
  </ol>;
}

export function ShanTuyet() {
  return <section className={styles.split} aria-labelledby="shan-tuyet">
    <figure className={styles.splitImage}><img src="/landing/1.jpg" alt="Cây chè Shan Tuyết cổ thụ trên núi Hà Giang" loading="lazy" decoding="async"/><figcaption>Chè Shan Tuyết cổ thụ · vùng cao Hà Giang</figcaption></figure>
    <div className={styles.splitText}>
      <p className={styles.eyebrow}>Di sản vùng cao</p>
      <h2 id="shan-tuyet">{SHAN_TUYET.title}</h2>
      <p>{SHAN_TUYET.body}</p>
      <dl className={styles.miniFacts}>{SHAN_TUYET.facts.map(([value, label, source, url]) => <div key={label}><dt>{value}</dt><dd>{label}<Source label={source} url={url}/></dd></div>)}</dl>
    </div>
  </section>;
}

export function Audiences() {
  return <section className={styles.band} aria-labelledby="doi-tuong">
    <SectionHead eyebrow="Cổng này dành cho" title="Năm nhóm đối tác, một mục tiêu chung" id="doi-tuong">
      <p>Nâng tầm trà Việt cần nhà nước, nhà khoa học, doanh nghiệp, người trồng chè và thị trường cùng nhìn một hướng.</p>
    </SectionHead>
    <ul className={styles.audiences}>{AUDIENCES.map(item => <li key={item.id}><h3>{item.title}</h3><p>{item.body}</p></li>)}</ul>
  </section>;
}

export function ProgrammeCards({ detailed = false }) {
  return <div className={detailed ? styles.programmesDetailed : styles.programmes}>
    {PROGRAMMES.map(programme => <article key={programme.id} id={programme.id}>
      <p className={styles.programmeNo}>{programme.no}</p>
      <h3>{programme.title}</h3>
      <p className={styles.programmeLead}>{programme.lead}</p>
      {detailed ? <>
        <p className={styles.tags}>{programme.for.map(tag => <span key={tag}>{tag}</span>)}</p>
        <div className={styles.twoCol}>
          <div><h4>Hoàng Long đóng góp</h4><ul>{programme.we.map(item => <li key={item}>{item}</li>)}</ul></div>
          <div><h4>Đề nghị phối hợp</h4><ul>{programme.partner.map(item => <li key={item}>{item}</li>)}</ul></div>
        </div>
        <Link className={styles.inlineCta} href={`/xuc-tien/lien-he?chu-de=${encodeURIComponent(programme.title)}`}>Đề nghị làm việc về chương trình này<ArrowRight aria-hidden="true"/></Link>
      </> : <Link className={styles.inlineCta} href={`/xuc-tien/hop-tac#${programme.id}`}>Xem chi tiết<ArrowRight aria-hidden="true"/></Link>}
    </article>)}
  </div>;
}

export function WorkProcess() {
  return <section className={styles.band} aria-labelledby="quy-trinh">
    <SectionHead eyebrow="Quy trình làm việc" title="Từ đề nghị đến văn bản hợp tác" id="quy-trinh"/>
    <ol className={styles.process}>{WORK_PROCESS.map(([title, body], index) => <li key={title}><span>{index + 1}</span><h3>{title}</h3><p>{body}</p></li>)}</ol>
  </section>;
}

export function CompanyFacts() {
  return <dl className={styles.companyFacts}>{COMPANY.facts.map(item => <div key={item.label}><dt>{item.value}</dt><dd>{item.label}</dd></div>)}</dl>;
}

export function DocumentList() {
  return <ul className={styles.documents}>{DOCUMENTS.map(doc => <li key={doc.href}>
    <a href={doc.href} download><Download aria-hidden="true"/><span><b>{doc.title}</b><small>PDF · {doc.lang}</small></span></a>
  </li>)}</ul>;
}

export function ClosingCall() {
  return <section className={styles.closing}>
    <p className={styles.eyebrow}>Cùng kiến tạo giá trị trà Việt</p>
    <h2>Mỗi vùng chè là một câu chuyện quốc gia.<br/><em>Hãy cùng kể nó cho thế giới.</em></h2>
    <div className={styles.closingActions}>
      <Link href="/xuc-tien/lien-he" className={styles.primary}>Gửi đề nghị làm việc<ArrowRight aria-hidden="true"/></Link>
      <Link href="/xuc-tien/nang-luc" className={styles.secondary}>Xem năng lực doanh nghiệp</Link>
    </div>
  </section>;
}
