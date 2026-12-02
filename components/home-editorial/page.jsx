"use client";
import Link from 'next/link';
import Image from 'next/image';
import { ArrowDown, ArrowRight, ClipboardList, PackageCheck, Truck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import PublicSiteHeader from '@/components/public/PublicSiteHeader';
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
    <picture><source media="(max-width: 700px)" srcSet="/hero-study/tea-still-life-small.webp"/><img className={styles.heroImage} src="/hero-study/tea-still-life-large.webp" alt="" width="1672" height="941" fetchPriority="high"/></picture><div className={styles.heroShade}/><div className={styles.heroTop}><span>NHÀ TRÀ HOÀNG LONG</span><span>VIỆT NAM · TEA HOUSE</span></div>
    <div className={styles.heroContent}><p className={styles.kicker}><span/> TRÀ VIỆT, GỬI ĐẾN THẾ GIỚI</p><h1>Trà Việt,<br/><em>từ đất đến người.</em></h1><p>Từ nhà máy trà tại Hà Giang, Hoàng Long giới thiệu những dòng trà Việt cho người thưởng trà, các thương hiệu đồ uống và đối tác thương mại.</p><div className={styles.heroActions}><Link href={`/catalog${campaign}`}>Khám phá bộ sưu tập <ArrowRight className={styles.arrow} aria-hidden="true"/></Link><Link href={`/wholesale${campaign}`}>Dành cho đối tác <ArrowRight className={styles.arrow} aria-hidden="true"/></Link></div></div><div className={styles.heroBottom}><span>HOUSE OF HOÀNG LONG</span><a href="#story">CUỘN ĐỂ KHÁM PHÁ <ArrowDown size={13} aria-hidden="true"/></a></div>
  </section>
  <section id="story" className={styles.story}><div className={styles.storyVisual}><img loading="lazy" decoding="async" src={home?.featured_photos?.[0] || "/landing/1.jpg"} alt="Hình ảnh từ thư viện Hoàng Long"/><span>01 / TỪ VÙNG TRÀ</span></div><div className={styles.storyText}><p className={styles.label}>NGUỒN CỘI &amp; CON NGƯỜI <span>01 — 04</span></p><h2>Từ vùng trà,<br/><em>đến nhà máy.</em></h2><p>Tại Tân Lập, Hà Giang, Hoàng Long làm việc với trà Việt từ khâu lựa chọn nguyên liệu đến chế biến và hoàn thiện sản phẩm.</p><p>Mỗi dòng trà được giới thiệu với hương vị và quy cách phù hợp, từ nhu cầu thưởng thức đến pha chế và cung ứng sỉ.</p>{home?.producer_quote?.vi && <p>“{home.producer_quote.vi}”{home?.producer_name && <> — {home.producer_name}</>}</p>}<Link className={styles.textLink} href={`/company${campaign}`}>Tìm hiểu về Hoàng Long <ArrowRight className={styles.arrow} aria-hidden="true"/></Link></div></section>
  <section id="collection" className={styles.collection}><div className={styles.sectionHead}><div><p className={styles.label}>TUYỂN CHỌN HOÀNG LONG <span>02 — 04</span></p><h2>Bốn dòng trà,<br/><em>bốn nét riêng.</em></h2></div><p>Từ hương mật êm dịu đến nét khói trầm sâu, mỗi dòng trà mở ra một cách thưởng thức và sáng tạo riêng.</p></div><div className={styles.teas}>{teas.map(t => <Link href={`/catalog${campaign}`} className={styles.tea} key={t.no}><div className={styles.teaPhoto}><Image src={t.image} alt={t.name} fill sizes="(max-width: 550px) 48vw, (max-width: 900px) 45vw, 25vw"/><span aria-hidden="true"><ArrowRight className={styles.arrow}/></span></div><div className={styles.teaTitle}><h3>{t.name}</h3><span>{t.no}</span></div><p>{t.note}</p></Link>)}</div><Link className={styles.textLink} href={`/catalog${campaign}`}>Xem danh mục trà <ArrowRight className={styles.arrow} aria-hidden="true"/></Link></section>
  <section className={styles.supplyProcess} id="quy-trinh-cung-ung" aria-labelledby="supply-title">
    <div className={styles.supplyIntro}>
      <div><p>Nhà máy Hoàng Long · Tân Lập, Hà Giang</p><h2 id="supply-title">Từ mẫu trà<br/>đến lô hàng.</h2></div>
      <p>Mẫu đã chọn là điểm đối chiếu khi chốt quy cách. Trước khi bàn giao, hai bên biết rõ khối lượng, lịch hàng và chứng từ cần có.</p>
    </div>
    <div className={styles.supplyVisual}>
      <img src="/landing/3.jpg" alt="Dây chuyền chế biến trà tại nhà máy Hoàng Long" loading="lazy" decoding="async"/>
      <div className={styles.supplySheet}>
        <p>Đơn sỉ &amp; xuất khẩu</p>
        <strong>Ba mốc để theo dõi một lô trà</strong>
        <ol>
          <li><ClipboardList aria-hidden="true"/><div><b>Chốt theo mẫu</b><span>Dòng trà, quy cách đóng gói và lịch hàng.</span></div></li>
          <li><PackageCheck aria-hidden="true"/><div><b>Kiểm tra trước khi xuất</b><span>Đối chiếu lô, số bao và chứng từ theo đơn.</span></div></li>
          <li><Truck aria-hidden="true"/><div><b>Bàn giao lô hàng</b><span>Xác nhận giao nhận và gửi vận đơn khi có.</span></div></li>
        </ol>
      </div>
    </div>
    <Link className={styles.textLink} href={`/wholesale${campaign}`}>Yêu cầu mẫu &amp; báo giá <ArrowRight className={styles.arrow} aria-hidden="true"/></Link>
  </section>
  <section className={styles.retail}><div className={styles.retailCopy}><p className={styles.label}>DÀNH CHO BẠN <span>04 — 04</span></p><h2>Chọn trà cho<br/><em>những ngày thường.</em></h2><p>Tìm một hương trà hợp gu, dành cho bàn trà của bạn hoặc làm quà cho người thân.</p><Link className={styles.textLink} href="/shop">Ghé cửa hàng trà <ArrowRight className={styles.arrow} aria-hidden="true"/></Link></div><figure className={styles.retailImage}><img loading="lazy" decoding="async" src="/hero-study/tea-moment-illustration.jpg" alt="Minh họa khoảnh khắc rót trà bên bàn gỗ"/></figure></section>
  <section className={styles.closing}><p>HOUSE OF HOÀNG LONG · VIETNAM</p><h2>Cùng trò chuyện<br/><em>về trà.</em></h2><Link href={`/wholesale${campaign}`}>Liên hệ hợp tác <ArrowRight className={styles.arrow} aria-hidden="true"/></Link></section>
  </main>
  <footer className={styles.footer}>
    <div className={styles.footerBrand}>
      <b>HOUSE OF HOÀNG LONG</b>
      <p>Trà Việt, cho những cuộc gặp gỡ.</p>
      <a href="tel:+84903333841">0903 333 841</a>
    </div>
    <nav className={styles.footerNav} aria-label="Khám phá Hoàng Long">
      <Link href={`/company${campaign}`}>Về Hoàng Long</Link>
      <Link href={`/catalog${campaign}`}>Danh mục trà</Link>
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
