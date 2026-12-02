import Link from 'next/link';
import PublicSiteHeader from '@/components/public/PublicSiteHeader';
import { guides, guideBase } from '@/lib/tea-search-guides';
import styles from './guides.module.css';
export const metadata = {title:'Kiến thức trà pha chế và mua trà sỉ | Hoàng Long',description:'Hướng dẫn lựa chọn trà nguyên liệu, thử mẫu, tính chi phí mỗi ly và mua trà số lượng lớn từ Hoàng Long.',alternates:{canonical:guideBase},openGraph:{type:'website',url:guideBase,title:'Kiến thức trà | Hoàng Long'}};
export default function GuidesPage(){return <><PublicSiteHeader/><main className={styles.main}><p className={styles.eyebrow}>HOÀNG LONG · KIẾN THỨC TRÀ</p><h1>Hiểu trà, chọn trà.</h1><p className={styles.intro}>Hướng dẫn thực hành dành cho quán đồ uống, nhà phân phối và người tìm hiểu trà Việt.</p><div className={styles.cards}>{guides.map(g=><article key={g.slug}><h2><Link href={'/kien-thuc/'+g.slug}>{g.title}</Link></h2><p>{g.description}</p><Link href={'/kien-thuc/'+g.slug}>Đọc hướng dẫn →</Link></article>)}</div><p><Link href="/catalog">Danh mục trà</Link> · <Link href="/wholesale">Yêu cầu mẫu & báo giá</Link></p></main></>;}
