"use client";
import Link from 'next/link';
import Image from 'next/image';
import { ArrowDown, ArrowRight, ClipboardList, PackageCheck, Truck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import PublicSiteHeader from '@/components/public/PublicSiteHeader';
import { CompanyAtGlance, DevelopmentVision, IndustryNews, InformationCentre } from '@/components/public/InstitutionalEditorial';
import HouseHome from '@/components/public/HouseHome';
import PolicyLinks from '@/components/PolicyLinks';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { createClient } from '@/lib/supabase/client';
import { recordPublicConversion } from '@/lib/public-attribution';
import styles from './study.module.css';

const teas = [
  { no: '01', name: 'Hồng trà Mật', note: 'Ấm áp · mật ong · caramel', image: '/export/core-hong-tra-shan-mat.jpeg' },
  { no: '02', name: 'Hồng trà Khói', note: 'Đậm sâu · gỗ · đậu đen', image: '/export/core-hong-tra-shan-khoi.jpeg' },
  { no: '03', name: 'Trà Xanh Mộc', note: 'Thanh mát · dịu nhẹ', image: '/export/core-luc-tra-shan-moc.jpeg' },
  { no: '04', name: 'Trà Hoa Ngọc Lan', note: 'Hương hoa · tinh tế', image: '/export/core-luc-tra-ngoc-lan.jpeg' },
];
export default function HeroStudy() {
  const {locale} = useLocale();
  const supabase = useMemo(() => createClient(), []);
  const [campaign, setCampaign] = useState('');
  const [home, setHome] = useState(null);
  useEffect(() => { let active = true; supabase.from('settings_home').select('featured_photos,producer_name,producer_photo,producer_role,producer_quote').eq('id', 1).maybeSingle().then(({data,error}) => { if (active && !error) setHome(data || null); }).catch(() => {}); return () => { active = false; }; }, [supabase]);
  useEffect(() => {
    if (locale !== 'vi') return;
    const incoming = new URLSearchParams(window.location.search);
    const safe = new URLSearchParams();
    for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']) {
      const value = incoming.get(key);
      if (value) safe.set(key, value.replace(/[^a-zA-Z0-9._-]/g,'-').slice(0,80));
    }
    safe.set('lang','vi');
    setCampaign(`?${safe}`);
    recordPublicConversion(supabase, 'home_view', {once:true,placement:'home'}).catch(() => {});
  }, [supabase, locale]);
  if (locale === 'en') return <HouseHome />;
  return <div className={styles.page}>
  <PublicSiteHeader/>
  <main>

  <section className={styles.hero}>
    <picture><source media="(max-width: 700px)" srcSet="/hero-study/tea-still-life-small.webp"/><img className={styles.heroImage} src="/hero-study/tea-still-life-large.webp" alt="" width="1672" height="941" fetchPriority="high"/></picture><div className={styles.heroShade}/><div className={styles.heroTop}><span>TRÀ HOÀNG LONG</span><span>VIỆT NAM · TỪ NĂM 1995</span></div>
    <div className={styles.heroContent}><p className={styles.kicker}><span/> SHAN TUYẾT HÀ GIANG · BẢN SẮC TRÀ VIỆT</p><h1>Từ di sản vùng cao<br/><em>đến tầm vóc trà Việt.</em></h1><p>Gìn giữ giá trị Shan Tuyết Hà Giang, kết nối tri thức làm trà qua các thế hệ với công nghệ chế biến hiện đại, hướng đến nâng tầm vị thế trà Việt Nam.</p><div className={styles.heroActions}><Link href={`/company${campaign}`}>Hồ sơ doanh nghiệp <ArrowRight className={styles.arrow} aria-hidden="true"/></Link><Link href={`/story${campaign}`}>Câu chuyện Shan Tuyết <ArrowRight className={styles.arrow} aria-hidden="true"/></Link></div></div><div className={styles.heroBottom}><span>TRÀ HOÀNG LONG</span><a href="#story">CUỘN ĐỂ KHÁM PHÁ <ArrowDown size={13} aria-hidden="true"/></a></div>
  </section>
  <CompanyAtGlance/>
  <section id="story" className={styles.story}><div className={styles.storyVisual}><img loading="lazy" decoding="async" src={home?.featured_photos?.[0] || "/landing/1.jpg"} alt="Hình ảnh từ thư viện Hoàng Long"/><span>01 / TỪ VÙNG TRÀ</span></div><div className={styles.storyText}><p className={styles.label}>DI SẢN &amp; NGUỒN CỘI <span>NGUỒN CỘI</span></p><h2>Shan Tuyết Hà Giang.<br/><em>Nguồn cội của một hành trình.</em></h2><p>Trên những triền núi đá và vùng mây cao Hà Giang, cây trà Shan Tuyết gắn bó với đời sống và tri thức làm trà của các cộng đồng bản địa qua nhiều thế hệ.</p><p>Từ nền tảng gia đình làm trà từ năm 1995, Hoàng Long tiếp nối nghề trà bằng lựa chọn nguyên liệu, nghiên cứu chế biến và phát triển sản phẩm. Chúng tôi hướng đến bảo tồn bản sắc vùng trà, nâng cao giá trị nông sản và mở rộng thị trường cho trà Việt.</p>{home?.producer_quote?.vi && <p>“{home.producer_quote.vi}”{home?.producer_name && <> — {home.producer_name}</>}</p>}<Link className={styles.textLink} href={`/story${campaign}`}>Khám phá nguồn cội <ArrowRight className={styles.arrow} aria-hidden="true"/></Link></div></section>
  <DevelopmentVision/>
  <section id="collection" className={styles.collection}><div className={styles.sectionHead}><div><p className={styles.label}>PHÁT TRIỂN SẢN PHẨM <span>DANH MỤC</span></p><h2>Bản sắc nguyên liệu.<br/><em>Giá trị sản phẩm.</em></h2></div><p>Danh mục chủ lực kết nối đặc tính nguyên liệu với kỹ thuật chế biến, đáp ứng nhu cầu thưởng trà, pha chế và phát triển thị trường trong nước, quốc tế.</p></div><div className={styles.teas}>{teas.map(t => <Link href={`/catalog${campaign}`} className={styles.tea} key={t.no}><div className={styles.teaPhoto}><Image src={t.image} alt={t.name} fill sizes="(max-width: 550px) 48vw, (max-width: 900px) 45vw, 25vw"/><span aria-hidden="true"><ArrowRight className={styles.arrow}/></span></div><div className={styles.teaTitle}><h3>{t.name}</h3><span>{t.no}</span></div><p>{t.note}</p></Link>)}</div><Link className={styles.textLink} href={`/catalog${campaign}`}>Xem danh mục trà <ArrowRight className={styles.arrow} aria-hidden="true"/></Link></section>
  <section className={styles.supplyProcess} id="quy-trinh-cung-ung" aria-labelledby="supply-title">
    <div className={styles.supplyIntro}>
      <div><p>Nhà máy Hoàng Long · Tân Lập, Hà Giang</p><h2 id="supply-title">Năng lực sản xuất.<br/>Chất lượng nhất quán.</h2></div>
      <p>Tiêu chuẩn hóa từ mẫu tham chiếu đến lô hàng, làm rõ quy cách, sản lượng, tiến độ và hồ sơ giao dịch. Đây là nền tảng cho hợp tác lâu dài và phát triển thị trường.</p>
    </div>
    <div className={styles.supplyVisual}>
      <img src="/landing/3.jpg" alt="Dây chuyền chế biến trà tại nhà máy Hoàng Long" loading="lazy" decoding="async"/>
      <div className={styles.supplySheet}>
        <p>QUẢN TRỊ CHẤT LƯỢNG &amp; CUNG ỨNG</p>
        <strong>Quy trình cung ứng theo lô</strong>
        <ol>
          <li><ClipboardList aria-hidden="true"/><div><b>Xác lập tiêu chuẩn theo mẫu</b><span>Dòng trà, quy cách đóng gói và lịch hàng.</span></div></li>
          <li><PackageCheck aria-hidden="true"/><div><b>Kiểm tra lô trước khi xuất</b><span>Đối chiếu lô, số bao và chứng từ theo đơn.</span></div></li>
          <li><Truck aria-hidden="true"/><div><b>Bàn giao &amp; đối chiếu</b><span>Xác nhận giao nhận và gửi vận đơn khi có.</span></div></li>
        </ol>
      </div>
    </div>
    <Link className={styles.textLink} href={`/wholesale${campaign}`}>Yêu cầu mẫu &amp; báo giá <ArrowRight className={styles.arrow} aria-hidden="true"/></Link>
  </section>
  <IndustryNews/>
  <InformationCentre/>
  <section className={styles.retail}><div className={styles.retailCopy}><p className={styles.label}>VĂN HÓA TRÀ VIỆT <span>THƯỞNG TRÀ</span></p><h2>Đưa văn hóa trà Việt<br/><em>vào đời sống đương đại.</em></h2><p>Từ bàn trà gia đình đến những món quà mang bản sắc Việt Nam, mỗi sản phẩm là một cách để tiếp cận và gìn giữ văn hóa thưởng trà.</p><Link className={styles.textLink} href="/shop">Ghé cửa hàng trà <ArrowRight className={styles.arrow} aria-hidden="true"/></Link></div><figure className={styles.retailImage}><img loading="lazy" decoding="async" src="/hero-study/tea-moment-illustration.jpg" alt="Minh họa khoảnh khắc rót trà bên bàn gỗ"/></figure></section>
  <section className={styles.closing}><p>TRÀ HOÀNG LONG · VIỆT NAM</p><h2>Cùng kiến tạo<br/><em>giá trị trà Việt.</em></h2><Link href={`/company${campaign}#contact`}>Liên hệ hợp tác <ArrowRight className={styles.arrow} aria-hidden="true"/></Link></section>
  </main>
  <footer className={styles.footer}>
    <div className={styles.footerBrand}>
      <b>TRÀ HOÀNG LONG</b>
      <p>Gìn giữ di sản. Phát triển giá trị trà Việt Nam.</p>
      <a href="tel:+84903333841">0903 333 841</a>
    </div>
    <nav className={styles.footerNav} aria-label="Khám phá Hoàng Long">
      <Link href={`/company${campaign}`}>Về Hoàng Long</Link>
      <Link href="/xuc-tien">Hợp tác &amp; xúc tiến</Link>
      <Link href={`/catalog${campaign}`}>Danh mục trà</Link>
      <Link href={`/news${campaign}`}>Bản tin ngành trà</Link>
      <Link href={`/cho-quan${campaign}`}>Mẫu trà cho quán</Link>
      <Link href="/shop">Cửa hàng</Link>
      <Link href="/kien-thuc">Kiến thức trà</Link>
    </nav>
    <div className={styles.footerUtility}>
      <Link href="/meet">Liên hệ</Link>
      <Link href="/privacy">Quyền riêng tư</Link>
      <span id="home-cookie-preferences"/>
      <PolicyLinks className={styles.footerPolicies}/>
    </div>
  </footer>
</div>; }
