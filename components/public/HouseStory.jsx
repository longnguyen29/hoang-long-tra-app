"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Globe2, Mountain } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { fromVendorRow } from "@/lib/mappers";
import { CATEGORIES } from "@/lib/constants";
import { useLocale } from "@/components/i18n/LocaleProvider";
import styles from "./PublicLongform.module.css";
import PublicSiteHeader from "./PublicSiteHeader";

const COPY = {
  "vi": {
    "back": "Trà Hoàng Long",
    "switcher": "EN",
    "eyebrow": "Shan Tuyết Hà Giang · Nghề trà từ năm 1995",
    "title": "Shan Tuyết Hà Giang. Từ di sản đến tương lai.",
    "intro": "Giữa những vùng núi cao Hà Giang, cây trà Shan Tuyết gắn với cảnh quan, sinh kế và tri thức bản địa. Hoàng Long tiếp nối nghề trà qua các thế hệ, hướng đến gìn giữ giá trị vùng nguyên liệu và đóng góp vào sự phát triển của ngành trà Việt Nam.",
    "chapter": "Gìn giữ nguồn cội. Đổi mới để phát triển.",
    "body": [
      "Từ năm 1995, gia đình Hoàng Long tích lũy kinh nghiệm làm trà qua từng mùa vụ. Với chúng tôi, Shan Tuyết không chỉ là nguyên liệu sản xuất mà còn là một phần bản sắc của vùng cao. Gìn giữ bản sắc ấy bắt đầu từ sự tôn trọng cây trà, người làm trà và đặc tính từng nguồn nguyên liệu.",
      "Tại cơ sở chế biến ở Tân Lập, Hoàng Long kết nối nguồn nguyên liệu vùng cao với năng lực sản xuất và nhu cầu thị trường. Chúng tôi hướng đến phát triển chuỗi giá trị có trách nhiệm, trong đó nguồn gốc và phẩm cấp được xác định theo từng sản phẩm và lô hàng, không đồng nhất xuất xứ của toàn bộ danh mục.",
      "Tri thức truyền thống cần được tiếp nối bằng khoa học và công nghệ. Hoàng Long phát triển kỹ thuật chế biến, trong đó có ứng dụng công nghệ hấp, đồng thời chú trọng đánh giá cảm quan, chuẩn hóa sản phẩm và hoàn thiện phương pháp quản trị chất lượng.",
      "Tầm nhìn của Hoàng Long là góp phần đưa trà Việt Nam trở thành một ngành hàng có giá trị cao, có bản sắc và năng lực cạnh tranh quốc tế. Chúng tôi mong muốn mở rộng hợp tác với cơ quan quản lý, tổ chức nghiên cứu, cộng đồng sản xuất và doanh nghiệp trên nền tảng minh bạch, trách nhiệm và phát triển dài hạn."
    ],
    "people": "Người làm trà & vùng nguyên liệu",
    "archive": "Ghi chép về trà & cách làm",
    "empty": "Những ghi chép về nghề trà đang được chuẩn bị.",
    "read": "Đọc ghi chép",
    "close": "Trở lại ghi chép",
    "closing": "Từ giá trị bản địa đến tầm vóc trà Việt Nam.",
    "tea": "Xem hồ sơ doanh nghiệp"
  },
  "en": {
    "back": "Trà Hoàng Long",
    "switcher": "VI",
    "eyebrow": "Hà Giang Shan Tuyết · Family tea-making since 1995",
    "title": "Hà Giang Shan Tuyết. From heritage to the future.",
    "intro": "In the highlands of Hà Giang, Shan Tuyết tea is part of the landscape, local livelihoods and knowledge. Building on generations of family tea-making experience, Hoàng Long aims to preserve the value of these origins and contribute to the development of Vietnam’s tea industry.",
    "chapter": "Preserve heritage. Advance through innovation.",
    "body": [
      "Since 1995, the Hoàng Long family has built its tea-making experience season by season. Shan Tuyết is more than a raw material: it is part of the identity of the highlands. Preserving that identity begins with respect for tea trees, tea makers and the distinct character of each origin.",
      "At its processing facility in Tân Lập, Hoàng Long connects highland tea origins with production and market needs. Our aim is a responsible value chain, with origin and grade identified for each product and lot rather than assumed across the entire range.",
      "Traditional knowledge is carried forward through science and technology. Hoàng Long develops processing methods, including steam processing, while placing emphasis on sensory evaluation, product specifications and quality management.",
      "Our vision is to contribute to a Vietnamese tea industry with greater value, a distinctive identity and international competitiveness. We welcome cooperation with public institutions, research organisations, producer communities and businesses on the basis of transparency, responsibility and long-term development."
    ],
    "people": "People & tea origins",
    "archive": "Notes on tea & practice",
    "empty": "Our tea-making records are being prepared.",
    "read": "Read the record",
    "close": "Return to the record",
    "closing": "From local heritage to a stronger Vietnamese tea industry.",
    "tea": "Explore the company profile"
  }
};

export default function HouseStory(){
  const {locale:lang,toggleLocale}=useLocale(); const [home,setHome]=useState(null); const [vendors,setVendors]=useState([]); const [articles,setArticles]=useState([]); const [active,setActive]=useState(null);
  const supabase=useMemo(()=>createClient(),[]); const t=COPY[lang]; const local=(v)=>v?.[lang]||v?.en||v?.vi||"";
  useEffect(()=>{let live=true;Promise.all([supabase.from("settings_home").select("*").eq("id",1).maybeSingle(),supabase.rpc("list_public_vendors"),supabase.from("wiki_articles").select("*").neq("category","brandkit")]).then(([h,v,a])=>{if(!live)return;if(!h.error)setHome(h.data);if(!v.error)setVendors((v.data||[]).map(fromVendorRow));if(!a.error)setArticles(a.data||[])});return()=>{live=false}},[supabase]);
  const activeArticle=articles.find(a=>a.id===active); const category=(id)=>CATEGORIES.find(c=>c.id===id)?.label?.[lang]||id;
  if(activeArticle)return <main className={styles.reader}><header><button onClick={()=>setActive(null)}><ArrowLeft size={17}/>{t.close}</button><button onClick={toggleLocale}><Globe2 size={15}/>{t.switcher}</button></header><article><p>{category(activeArticle.category)}</p><h1>{local(activeArticle.title)}</h1><div>{local(activeArticle.body)}</div></article></main>;
  return <main className={styles.page}>
    <PublicSiteHeader/>
    <section className={styles.storyHero}><div><p>{t.eyebrow}</p><h1>{t.title}</h1><p>{t.intro}</p></div><figure><img src={home?.featured_photos?.[0]||"/landing/1.jpg"} alt={lang==="vi"?"Nguồn trà trong thư viện ảnh Hoàng Long":"Tea origin from the Hoàng Long archive"}/><figcaption>Hà Giang · Việt Nam</figcaption></figure></section>

    <section className={styles.chapter}><div><Mountain size={21}/><h2>{t.chapter}</h2></div><div>{t.body.map((p,i)=><p key={i}>{p}</p>)}</div></section>
    {(home?.producer_name||vendors.length>0)&&<section className={styles.people}><header><h2>{t.people}</h2></header>{home?.producer_name&&<article className={styles.producer}><figure><img src={home.producer_photo||"/landing/2.jpg"} alt={home.producer_name}/></figure><div>{local(home.producer_quote)&&<blockquote>“{local(home.producer_quote)}”</blockquote>}<h3>{home.producer_name}</h3><p>{local(home.producer_role)}</p></div></article>}<div className={styles.vendorGrid}>{vendors.map(v=><article key={v.id}>{v.photo&&<img src={v.photo} alt={v.name}/>}<span>{v.region}</span><h3>{v.name}</h3><p>{local(v.story)}</p></article>)}</div></section>}
    <section className={styles.archive}><header><h2>{t.archive}</h2><p>{articles.length?`${articles.length} ${lang==="vi"?"ghi chép đang mở":"records available"}`:t.empty}</p></header><div>{articles.map((a,i)=><button key={a.id} onClick={()=>setActive(a.id)}><span>{String(i+1).padStart(2,"0")}</span><span><small>{category(a.category)}</small><b>{local(a.title)}</b></span><span>{t.read}<ArrowRight size={16}/></span></button>)}</div></section>
    <footer className={styles.longFooter}><p>{t.closing}</p><Link href={`/company?lang=${lang}`}>{t.tea}<ArrowRight size={17}/></Link></footer>
  </main>
}
