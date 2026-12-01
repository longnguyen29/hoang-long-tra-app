"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, MessageCircle, Minus, Plus, ShoppingBag, Truck, ChevronRight, ShieldCheck } from "lucide-react";
import { EVENT_CONTACT } from "@/lib/event-contact";
import { retailOptions, retailProductFacts, retailProductHref, retailStockBadge } from "@/lib/retail-catalog";
import { retailTeaCharacteristics } from "@/lib/retail-tea-characteristics";
import { campaignSelection } from "@/lib/retail-campaign-selection";
import { retailVolumeBenefits, RETAIL_VOLUME_POLICY } from "@/lib/retail-volume-policy";
import RetailCheckoutDrawer from "./RetailCheckoutDrawer";
import { RETAIL_CART_MAX } from "@/lib/retail-cart";
import { sellingUnitLabel } from "@/lib/selling-units";
import { RetailCampaignFAQ } from "./RetailCampaignIntro";
import { useRetailCart } from "./RetailCartProvider";
import styles from "./RetailCampaignLanding.module.css";

const featured = ["hong-tra-shan-mat","hong-tra-shan-khoi","luc-tra-shan-mv4nnv9p","luc-tra-lai-tieu-chuan","luc-tra-ngoc-lan","tra-gao-sen-3-lan","bach-mau-don"];
const money = value => new Intl.NumberFormat("vi-VN",{style:"currency",currency:"VND",maximumFractionDigits:0}).format(value);
const packLabel = (option,locale) => option.displayWeight || ("1 " + sellingUnitLabel(option.unit,locale));
// Publish only customer-approved, attributable feedback; each review must name the purchased tea.
// Do not populate with synthetic quotes, ratings or sales counts.
const approvedReviews = [];

function Photo({ product, name, thumb=false }) {
  const [failed,setFailed]=useState(false);
  return <div className={thumb?styles.thumb:styles.photo}>
    {product.photoUrl && !failed ? <img src={product.photoUrl} alt={thumb?"":name} onError={()=>setFailed(true)} style={{objectPosition:product.photoPosition||"center"}}/> : <div className={styles.photoFallback}><b>TRÀ HOÀNG LONG</b>{!thumb && <span>{name}</span>}</div>}
  </div>;
}

export default function RetailCampaignLanding({products,locale,catalogStatus,onOrder}) {
  const vi=locale!=="en";
  const {cart,addSelection,openCart}=useRetailCart();
  const [requested,setRequested]=useState("");
  const [packKey,setPackKey]=useState("");
  const [qty,setQty]=useState(1);
  const [feedback,setFeedback]=useState("");
  const [filter,setFilter]=useState("all");
  const [orderVisible,setOrderVisible]=useState(false);
  const [offer,setOffer]=useState("single");
  const [mixKeys,setMixKeys]=useState([]);
  const sellable=products.filter(p=>retailOptions(p).some(o=>o.orderable));
  const ordered=[...sellable].sort((a,b)=>{
    const ai=featured.indexOf(a.id),bi=featured.indexOf(b.id);
    return (ai<0?999:ai)-(bi<0?999:bi);
  });
  const selected=ordered.find(p=>p.id===requested)||ordered[0];
  const count=Object.values(cart).reduce((sum,n)=>sum+n,0);

  useEffect(()=>{
    const read=()=>{setRequested(new URLSearchParams(window.location.search).get("tea")||"");setPackKey("");setQty(1);setFeedback("");setFilter("all");setOffer("single");setMixKeys([]);};
    read(); window.addEventListener("popstate",read);return()=>window.removeEventListener("popstate",read);
  },[]);
  useEffect(()=>{
    if(catalogStatus!=="ready" || !selected) return;
    const order=document.getElementById("campaign-order");
    if(!order) return;
    const observer=new IntersectionObserver(([entry])=>setOrderVisible(entry.isIntersecting),{rootMargin:"0px 0px -64px 0px"});
    observer.observe(order);
    return()=>observer.disconnect();
  },[catalogStatus,Boolean(selected)]);
  function choose(id){
    setRequested(id);setPackKey("");setQty(1);setFeedback("");setOffer("single");setMixKeys([]);
    const url=new URL(window.location.href);
    url.searchParams.set("tea",id);
    window.history.replaceState(window.history.state,"",url.pathname+url.search+url.hash);
  }
  if(catalogStatus!=="ready")return <section className={styles.wait} role="status">{catalogStatus==="error"?<><p>{vi?"Chưa tải được sản phẩm.":"Could not load teas."}</p><button onClick={()=>window.location.reload()}>{vi?"Tải lại":"Reload"}</button></>:vi?"Đang tải trà…":"Loading tea…"}</section>;
  if(!selected)return <section className={styles.wait}>{vi?"Chưa có trà mở bán.":"No teas currently available."}</section>;

  const facts=retailProductFacts(selected,locale);
  const options=retailOptions(selected);
  const active=options.find(o=>o.key===packKey&&o.orderable)||options.find(o=>o.orderable);
  const max=active?Math.min(RETAIL_CART_MAX,active.stock??RETAIL_CART_MAX):0;
  const quantity=Math.min(qty,max);
  const allOptions=ordered.flatMap(retailOptions).filter(o=>o.orderable);
  const mix=mixKeys.length===3?mixKeys:[active.key,active.key,active.key];
  const entries=offer==="mix"?mix.map(key=>({key,qty:1})):[{key:active.key,qty:quantity}];
  const resolved=campaignSelection(entries,allOptions);
  const benefits=retailVolumeBenefits(resolved?.lines||[]);
  const canBuy=Boolean(resolved);
  const canAdd=Boolean(campaignSelection(entries,allOptions,cart));
  const mixPreview=campaignSelection(mix.map(key=>({key,qty:1})),allOptions);
  const singlePreview=retailVolumeBenefits([{...active,qty:quantity}]);
  const mixBenefits=mixPreview?retailVolumeBenefits(mixPreview.lines):null;
  const totalPacks=entries.reduce((n,e)=>n+e.qty,0);
  const characteristics=retailTeaCharacteristics(selected,locale);
  const notes=characteristics?.signatureNotes?.length?characteristics.signatureNotes:facts.flavors||[];
  const stock=retailStockBadge(selected,active,locale);
  const groups=[...new Map(ordered.map(p=>{const f=retailProductFacts(p,locale);return [f.groupId,f.groupLabel]}).filter(([id])=>id))];
  const visible=filter==="all"?ordered:ordered.filter(p=>retailProductFacts(p,locale).groupId===filter);
  function purchase(direct){
    if(direct&&!canBuy||!direct&&!canAdd)return;
    if(direct){const order=document.getElementById("campaign-order");order?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});return;}
    const ok=addSelection(entries);
    setFeedback(ok?(vi?"Đã thêm vào giỏ hàng.":"Added to cart."):vi?"Không thể đặt quy cách này. Kiểm tra lại số lượng.":"This pack is unavailable. Check quantity.");
  }

  return <div className={styles.landing}>
    <header className={styles.header}>
      <Link href="/shop" className={styles.brand}>TRÀ HOÀNG LONG</Link>
      <button type="button" onClick={openCart} aria-label={vi?`Mở giỏ hàng có ${count} sản phẩm`:`Open cart with ${count} items`}><ShoppingBag size={21}/><span>{count}</span></button>
    </header>
    <article className={styles.feature} id="tea-selection">
      <div className={styles.visual}>
        <Photo key={selected.id+selected.photoUrl} product={selected} name={facts.name}/>
        <div className={styles.photoCaption}><span>{facts.groupLabel}</span><span>{vi?"Trà Hoàng Long":"Hoang Long Tea"}</span></div>
      </div>
      <div className={styles.purchase}>
        <div className={styles.dealStrip}><b>{vi?"ƯU ĐÃI MUA TRÀ TRỰC TIẾP":"DIRECT TEA OFFER"}</b><span>{vi?"Chọn trà theo gu":"Mix your own teas"}</span></div>
        <div className={styles.priceRow}><strong>{money(active.price)}</strong><span>/ {packLabel(active,locale)}</span>{stock&&<small>{stock.label}</small>}</div>
        <h1>{facts.name}</h1>
        {notes.length>0&&<p className={styles.notes}>{notes.slice(0,3).join(" · ")}</p>}
        <div className={styles.shipping}><Truck size={19}/><span>{vi?"Miễn phí giao tiêu chuẩn từ 5kg trà":"Free standard domestic delivery from 5kg of tea"}</span><Link href="/shipping" aria-label={vi?"Chính sách giao hàng":"Shipping policy"}><ChevronRight size={16} aria-hidden="true"/></Link></div>
        <section className={styles.choose}>
          <h2>{vi?"Chọn dòng trà":"Choose your tea"}</h2>
          <div className={styles.groups}>{[["all",vi?"Tất cả":"All"],...groups].map(([id,label])=><button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label}</button>)}</div>
          <div className={styles.teas}>{visible.map(p=>{
            const name=retailProductFacts(p,locale).name;
            return <button type="button" key={p.id} aria-label={name} aria-pressed={p.id===selected.id} onClick={()=>choose(p.id)}><Photo key={p.id+p.photoUrl} product={p} name={name} thumb/><span>{name}</span>{p.id===selected.id&&<Check size={13}/>}</button>;
          })}</div>
        </section>
        <section className={styles.choose}>
          <h2>{vi?"Phân loại / Quy cách":"Select pack"}</h2>
          <div className={styles.packs}>{options.map(o=><button type="button" key={o.key} aria-pressed={o.key===active.key} disabled={!o.orderable} onClick={()=>{setPackKey(o.key);setQty(1);setFeedback("");setOffer("single");setMixKeys([]);}}><b>{packLabel(o,locale)}</b><span>{o.price===null?(vi?"Liên hệ":"Ask for price"):money(o.price)}</span>{!o.orderable&&<small>{vi?"Chưa mở bán":"Unavailable"}</small>}</button>)}</div>
        </section>
        <section className={styles.offerSection}><h2>{vi?"Chọn gói mua":"Choose your offer"}</h2>
          <button type="button" className={styles.offerCard} aria-pressed={offer==="single"} onClick={()=>{setOffer("single");setFeedback("");}}><span className={styles.radioMark}/><span><b>{vi?"Mua lẻ":"Single tea"}</b><small>{vi?"Chọn số lượng theo nhu cầu":"Choose your quantity"}</small></span><strong>{money(singlePreview.total)}</strong></button>
          <button type="button" className={styles.offerCard} aria-pressed={offer==="mix"} onClick={()=>{setOffer("mix");setFeedback("");}}><span className={styles.radioMark}/><span><b>{vi?"Combo 3 gói · Tự chọn":"Choose any 3 packs"}</b><small>{vi?"Đổi từng loại trà và quy cách":"Mix teas and pack sizes"}</small></span><strong>{mixBenefits?money(mixBenefits.total):"—"}</strong></button>
          {offer==="mix"&&<div className={styles.mixRows}>{mix.map((key,i)=><label key={i}><span>{(vi?"Gói ":"Pack ")+(i+1)}</span><select aria-label={(vi?"Gói ":"Pack ")+(i+1)} value={key} onChange={event=>{setMixKeys(mix.map((k,j)=>i===j?event.target.value:k));setFeedback("");}}>{allOptions.map(o=><option key={o.key} value={o.key}>{retailProductFacts(o.product,locale).name} · {packLabel(o,locale)} · {money(o.price)}</option>)}</select></label>)}</div>}
          {!canBuy&&<p role="alert">{vi?"Combo vượt tồn kho hiện tại. Hãy đổi quy cách hoặc loại trà.":"Selection exceeds available stock. Choose another pack."}</p>}
        </section>
        {offer==="single"&&<div className={styles.quantity}><b>{vi?"Số lượng":"Quantity"}</b><div><button type="button" aria-label={vi?"Giảm số lượng":"Decrease quantity"} disabled={quantity<=1} onClick={()=>setQty(quantity-1)}><Minus size={16}/></button><output>{quantity}</output><button type="button" aria-label={vi?"Tăng số lượng":"Increase quantity"} disabled={quantity>=max} onClick={()=>setQty(quantity+1)}><Plus size={16}/></button></div></div>}
        {canBuy&&<div className={styles.offerBenefits}><Truck size={18}/><span>{benefits.freeShippingEligible?(vi?"Đủ điều kiện miễn phí giao tiêu chuẩn":"Eligible for free standard delivery"):(vi?"Thêm "+Number(benefits.toFreeShippingKg.toFixed(3))+" kg trà để đạt miễn phí giao tiêu chuẩn":Number(benefits.toFreeShippingKg.toFixed(3))+" kg more for free standard delivery")}</span></div>}
        <div className={styles.total}><span>{vi?"Tổng tiền hàng":"Merchandise subtotal"}</span><strong>{canBuy?money(benefits.total):"—"}</strong></div>
        {canBuy&&benefits.discount>0&&<p className={styles.saving}>{vi?"Giảm giá theo lượng trà: ":"Volume discount: "}{money(benefits.discount)}</p>}
        {offer==="mix"&&canBuy&&<p className={styles.saving}>{vi?"Trung bình mỗi gói: ":"Average per pack: "}{money(benefits.total/totalPacks)}</p>}
        <div className={styles.actions} data-order-visible={orderVisible}><a href={EVENT_CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer" aria-label={vi?"Chat tư vấn":"Chat"}><MessageCircle size={21}/><small>Chat</small></a><button type="button" disabled={!canAdd} onClick={()=>purchase(false)}>{vi?"Thêm vào giỏ":"Add to cart"}</button><button type="button" disabled={!canBuy} onClick={()=>purchase(true)}>{vi?"Mua ngay":"Buy now"}<small>{canBuy?money(benefits.total):"—"}</small></button></div>
        {feedback&&<p role="status" className={styles.feedback}>{feedback} <button type="button" onClick={openCart}>{vi?"Xem giỏ":"View cart"}</button></p>}
        <p className={styles.disclaimer}>{vi?"Mua ngay chuyển đến form đặt hàng với các gói đã chọn. Phí giao và phương thức thanh toán được xác nhận trước khi trả tiền.":"Buy now moves to the order form with your selected packs. Delivery charges and payment method are confirmed before payment."}</p>
      </div>
    </article>
    <section className={styles.trust}><div><ShieldCheck size={22}/><span>{vi?"Mua trực tiếp từ Hoàng Long":"Buy directly from Hoang Long"}</span></div><div><Truck size={22}/><span>{vi?"Giao hàng toàn quốc":"Domestic delivery"}</span></div><div><MessageCircle size={22}/><span>{vi?"Tư vấn chọn trà":"Tea advice"}</span></div></section>
    <section className={styles.detail}><h2>{vi?"Về dòng trà đang chọn":"About this tea"}</h2><h3>{facts.name}</h3>{facts.note&&<p>{facts.note}</p>}{notes.length>0&&<div className={styles.noteTags}>{notes.map((note,i)=><span key={i}>{note}</span>)}</div>}<Link href={retailProductHref(selected.id,locale)}>{vi?"Xem chi tiết nguồn gốc và cách pha":"Read more about origin and brewing"} <ChevronRight size={16}/></Link></section>
    {approvedReviews.length>0&&<section className={styles.detail}><h2>{vi?"Khách hàng nói về Trà Hoàng Long":"What customers say about Hoang Long tea"}</h2>{approvedReviews.map(review=><figure key={review.id}><blockquote>{review.quote}</blockquote><figcaption>{review.displayName} · {review.productName}</figcaption></figure>)}</section>}
    <section className={styles.detail}><h2>{vi?"Ưu đãi theo lượng trà":"Tea quantity benefits"}</h2><div className={styles.tiers}>{[[RETAIL_VOLUME_POLICY.freeShippingGrams/1000,vi?"Miễn phí giao tiêu chuẩn":"Free standard delivery"],...RETAIL_VOLUME_POLICY.tiers.map(tier=>[tier.grams/1000,"-"+tier.percent+"%"])].map(([kg,benefit])=><div key={kg}><b>{kg}kg+</b><span>{benefit}</span></div>)}</div><p>{vi?"Áp dụng cho trà có khối lượng xác định. Chiết khấu cao nhất đủ điều kiện được tính tự động khi đặt hàng.":"Applies to eligible tea of known weight; the highest applicable discount is calculated at checkout."}</p></section>
    <section id="campaign-order" className={styles.orderSection}><div className={styles.orderLead}><span>{vi?"ĐƠN HÀNG CỦA BẠN":"YOUR ORDER"}</span><b>{totalPacks} {vi?"gói":"packs"} · {canBuy?money(benefits.total):"—"}</b><a href="#tea-selection">{vi?"Thay đổi":"Edit"}</a></div><RetailCheckoutDrawer locale={locale} inlineLines={resolved?.lines||[]} onOrder={onOrder}/></section>
    <RetailCampaignFAQ locale={locale}/>
    <footer className={styles.bottom}><Link href="/shop">{vi?"Xem cửa hàng trà":"Browse tea shop"}</Link><span>Trà Hoàng Long</span></footer>
  </div>;
}
