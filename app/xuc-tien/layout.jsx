import BrandMark from "@/components/BrandMark";
import Link from "next/link";
import { PORTAL_NAV, CONTACT, COMPANY } from "@/lib/trade-promotion";
import PortalNav from "./PortalNav";
import styles from "./portal.module.css";

export const metadata = {
  title: { default: "Trà Việt · Cổng hợp tác & xúc tiến | Trà Hoàng Long", template: "%s · Cổng hợp tác & xúc tiến Trà Hoàng Long" },
  description: "Cổng thông tin hợp tác của Trà Hoàng Long dành cho chính quyền địa phương, cơ quan xúc tiến, hiệp hội, nhà đầu tư và đối tác quốc tế: vùng chè Việt Nam, Shan Tuyết Hà Giang, chương trình hợp tác và năng lực doanh nghiệp.",
  alternates: { canonical: "https://www.hoanglongtra.com/xuc-tien" },
  openGraph: { type: "website", locale: "vi_VN", siteName: "Trà Hoàng Long", images: ["https://www.hoanglongtra.com/landing/1.jpg"] },
};

export default function PortalLayout({ children }) {
  return <div className={styles.portal}>
    <a href="#noi-dung" className={styles.skip}>Đến nội dung chính</a>
    <div className={styles.utility}>
      <span>Cổng thông tin doanh nghiệp · không phải cơ quan nhà nước</span>
      <span><a href={`tel:${CONTACT.phone}`}>{CONTACT.phoneLabel}</a> · <a href={CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer">Zalo</a> · <Link href="/en">English</Link></span>
    </div>
    <header className={styles.header}>
      <Link href="/xuc-tien" className={styles.brand} aria-label="Cổng hợp tác & xúc tiến Trà Hoàng Long — trang chủ">
        <span className={styles.seal} aria-hidden="true"><BrandMark/></span>
        <span><b>TRÀ HOÀNG LONG</b><small>Cổng hợp tác &amp; xúc tiến trà Việt</small></span>
      </Link>
      <PortalNav items={PORTAL_NAV}/>
    </header>
    <div id="noi-dung" tabIndex={-1}>{children}</div>
    <footer className={styles.footer}>
      <div className={styles.footerGrid}>
        <div>
          <p className={styles.footerSeal} aria-hidden="true"><BrandMark/></p>
          <p className={styles.footerName}>{COMPANY.legal.name}</p>
          <p>Mã số thuế {COMPANY.legal.taxNumber}</p>
          <p>{CONTACT.address}</p>
          <p><a href={`tel:${CONTACT.phone}`}>{CONTACT.phoneLabel}</a> · {CONTACT.hours}</p>
        </div>
        <nav aria-label="Cổng hợp tác">
          <h2>Cổng hợp tác</h2>
          {PORTAL_NAV.map(item => <Link key={item.href} href={item.href}>{item.label}</Link>)}
        </nav>
        <nav aria-label="Trà Hoàng Long">
          <h2>Trà Hoàng Long</h2>
          <Link href="/">Trang chủ trà Việt</Link>
          <Link href="/thuong-hieu">Nhà làm trà Hoàng Long</Link>
          <Link href="/company">Hồ sơ doanh nghiệp</Link>
          <Link href="/catalog">Danh mục trà</Link>
          <Link href="/news">Bản tin ngành trà</Link>
          <Link href="/shop">Cửa hàng</Link>
        </nav>
      </div>
      <p className={styles.footerNote}>Số liệu ngành được trích dẫn từ nguồn công khai có ghi rõ xuất xứ; số liệu doanh nghiệp do Trà Hoàng Long công bố. Các chương trình là đề xuất hợp tác, không phải cam kết hay xác nhận của cơ quan nhà nước.</p>
    </footer>
  </div>;
}
