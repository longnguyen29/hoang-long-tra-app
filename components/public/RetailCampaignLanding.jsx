"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, MessageCircle, Minus, Plus, ShoppingBag, Truck, ChevronRight, ShieldCheck, Leaf, Coffee, Clock3, Image as ImageIcon, BookOpen, Maximize2, X, Phone, ChevronLeft, Wallet } from "lucide-react";
import { EVENT_CONTACT } from "@/lib/event-contact";
import { retailOptions, retailProductFacts, retailProductHref, retailStockBadge } from "@/lib/retail-catalog";
import { retailTeaCharacteristics } from "@/lib/retail-tea-characteristics";
import { campaignPhotoSources, campaignPackValue, campaignShippingProgress } from "@/lib/retail-campaign-media";
import { campaignSelection, defaultCampaignMix } from "@/lib/retail-campaign-selection";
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
  const sources=campaignPhotoSources(product);
  const [failed,setFailed]=useState([]);
  const src=sources.find(url=>!failed.includes(url));
  return <div className={thumb?styles.thumb:styles.photo}>
    {src ? <img src={src} alt={thumb?"":name} loading={thumb?"lazy":"eager"} fetchPriority={thumb?"auto":"high"} decoding="async" onError={()=>setFailed(old=>[...old,src])} style={{objectPosition:product.photoPosition||"center"}}/> : <div className={styles.photoFallback}><Leaf size={thumb?12:28} aria-hidden="true"/><b>TRÀ HOÀNG LONG</b>{!thumb && <span>{name}</span>}</div>}
  </div>;
}

function TeaGallery({product,facts,characteristics,notes,locale}) {
  const vi=locale!=="en";
  const [slide,setSlide]=useState("photo");
  const zoomRef=useRef(null);
  const touch=useRef(null);
  const [zoomed,setZoomed]=useState(false);
  const tabs=[["photo",vi?"Ảnh trà":"Tea photo",ImageIcon],["taste",vi?"Hương vị":"Taste",Coffee],["brew",vi?"Cách pha":"Brewing",BookOpen],["house",vi?"Nhà làm trà":"Our house",Leaf]];
  const currentIndex=tabs.findIndex(([id])=>id===slide);
  function move(delta){setSlide(tabs[(currentIndex+delta+tabs.length)%tabs.length][0]);}
  function openZoom(){const dialog=zoomRef.current;if(dialog&&!dialog.open){dialog.showModal();setZoomed(true);}}
  function closeZoom(){zoomRef.current?.close();setZoomed(false);}
  const canZoom=slide==="house"||(slide==="photo"&&campaignPhotoSources(product).length>0);
  return <>
    <div className={styles.galleryStage} onTouchStart={e=>{touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY};}} onTouchEnd={e=>{const start=touch.current;touch.current=null;if(!start)return;const end=e.changedTouches[0];const dx=end.clientX-start.x,dy=end.clientY-start.y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1);}}>
      {slide==="photo"?<Photo key={product.id+product.photoUrl} product={product} name={facts.name}/>:slide==="house"?<figure className={styles.archiveImage}><img src="/landing/1.jpg" alt={vi?"Cây trà trong thư viện ảnh Hoàng Long":"Tea tree from the Hoang Long archive"}/><figcaption>{vi?"Tư liệu Nhà làm trà Hoàng Long · Không đại diện cho một lô hàng cụ thể":"Hoang Long archive · Not a specific product lot"}</figcaption></figure>:<div className={styles.editorialSlide}>
        <span className={styles.galleryKicker}>TRÀ HOÀNG LONG</span>
        <h2>{slide==="taste"?(vi?"Hương vị của dòng trà":"Tea character"):(vi?"Pha trà theo gu":"Brew to your taste")}</h2>
        <div className={styles.slideProduct}><Photo key={product.id+product.photoUrl} product={product} name={facts.name} thumb/><b>{facts.name}</b></div>
        {slide==="taste"?<>
          {characteristics?.feeling&&<strong>{characteristics.feeling}</strong>}
          {!!notes.length&&<div className={styles.noteTags}>{notes.map((note,i)=><span key={i}>{note}</span>)}</div>}
          <p>{facts.note||characteristics?.serving|| (vi?"Chọn quy cách phù hợp và thử hương vị theo cách pha của bạn.":"Explore the tea in your preferred brewing style.")}</p>
        </>:<>
          {facts.brew&&<p>{facts.brew}</p>}
          {characteristics?.serving&&<p>{characteristics.serving}</p>}
          {!facts.brew&&!characteristics?.serving&&<p>{vi?"Liên hệ Hoàng Long để được hướng dẫn pha dòng trà đang chọn.":"Ask Hoang Long for brewing guidance for this tea."}</p>}
        </>}
      </div>}
      <div className={styles.galleryControls}><button type="button" className={styles.galleryArrow} aria-label={vi?"Ảnh trước":"Previous image"} onClick={()=>move(-1)}><ChevronLeft size={18}/></button><div className={styles.galleryDots} aria-label={vi?"Chọn ảnh":"Choose image"}>{tabs.map(([id,label],i)=><button key={id} type="button" aria-label={(vi?"Trang ảnh ":"Slide ")+(i+1)+": "+label} aria-current={slide===id?"true":undefined} onClick={()=>setSlide(id)}><span/></button>)}</div><button type="button" className={styles.galleryArrow} aria-label={vi?"Ảnh tiếp theo":"Next image"} onClick={()=>move(1)}><ChevronRight size={18}/></button></div>
      {canZoom&&<button type="button" className={styles.zoomButton} onClick={openZoom} aria-label={vi?"Phóng to ảnh":"Enlarge photo"}><Maximize2 size={18}/></button>}
      <span className={styles.slideCounter}>{currentIndex+1}/{tabs.length}</span>
    </div>
    <div className={styles.galleryTabs} aria-label={vi?"Thông tin bằng hình ảnh":"Visual information"}>{tabs.map(([id,label,Icon])=><button key={id} type="button" aria-label={label} aria-pressed={slide===id} onClick={()=>setSlide(id)}>{id==="photo"?<Photo key={product.id+product.photoUrl} product={product} name={facts.name} thumb/>:<Icon size={21} aria-hidden="true"/>}<span>{label}</span></button>)}</div>
    <div className={styles.photoCaption}><span>{facts.groupLabel}</span><span>{vi?"Trà Hoàng Long":"Hoang Long Tea"}</span></div>
    <dialog ref={zoomRef} className={styles.zoomDialog} aria-label={vi?"Ảnh phóng to":"Enlarged photo"} onClose={()=>setZoomed(false)} onClick={e=>{if(e.target===e.currentTarget)closeZoom();}}><button type="button" className={styles.zoomClose} aria-label={vi?"Đóng ảnh":"Close photo"} onClick={closeZoom}><X size={22}/></button>{zoomed&&(slide==="house"?<img src="/landing/1.jpg" alt={vi?"Tư liệu cây trà Hoàng Long":"Hoang Long tea tree archive"}/>:<Photo product={product} name={facts.name}/>)}</dialog>
  </>;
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
  const suggestedMix=defaultCampaignMix(active,allOptions);
  const mix=mixKeys.length===3?mixKeys:suggestedMix;
  const hasCombo=mix.length===3;
  const entries=offer==="mix"?mix.map(key=>({key,qty:1})):[{key:active.key,qty:quantity}];
  const resolved=offer==="mix"&&!hasCombo?null:campaignSelection(entries,allOptions);
  const benefits=retailVolumeBenefits(resolved?.lines||[]);
  const canBuy=Boolean(resolved);
  const canAdd=canBuy&&Boolean(campaignSelection(entries,allOptions,cart));
  const mixPreview=hasCombo?campaignSelection(mix.map(key=>({key,qty:1})),allOptions):null;
  const singlePreview=retailVolumeBenefits([{...active,qty:quantity}]);
  const mixBenefits=mixPreview?retailVolumeBenefits(mixPreview.lines):null;
  const totalPacks=entries.reduce((n,e)=>n+e.qty,0);
  const characteristics=retailTeaCharacteristics(selected,locale);
  const notes=characteristics?.signatureNotes?.length?characteristics.signatureNotes:facts.flavors||[];
  const stock=retailStockBadge(selected,active,locale);
  const packValue=campaignPackValue(active,options);
  const progress=campaignShippingProgress(benefits);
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
        <TeaGallery key={selected.id} product={selected} facts={facts} characteristics={characteristics} notes={notes} locale={locale}/>
      </div>
      <div className={styles.purchase}>
        <div className={styles.dealStrip}><b>{vi?"ƯU ĐÃI MUA TRÀ TRỰC TIẾP":"DIRECT TEA OFFER"}</b><span>{vi?"Chọn trà theo gu":"Mix your own teas"}</span></div>
        <div className={styles.priceRow}><strong>{new Intl.NumberFormat("vi-VN").format(active.price)}<sup>₫</sup></strong><span>/ {packLabel(active,locale)}</span>{stock&&<small>{stock.label}</small>}</div>
        <h1>{facts.name}</h1>
        {packValue&&<div className={styles.packValue}><span>{vi?"Quy đổi: ":"Equivalent: "}{money(packValue.perKg)}/kg</span>{packValue.savings>0&&<b>{vi?"Tiết kiệm "+money(packValue.savings)+" so với gói nhỏ cùng khối lượng":"Save "+money(packValue.savings)+" versus smaller packs for the same weight"}</b>}</div>}
        {notes.length>0&&<p className={styles.notes}>{notes.slice(0,3).join(" · ")}</p>}
        <div className={styles.shipping}><Truck size={19}/><span><b>{vi?"Giao hàng toàn quốc":"Domestic delivery"}</b><small>{vi?"Dự kiến 2–5 ngày làm việc sau khi gửi; vùng xa 3–7 ngày.":"Estimated 2–5 business days after dispatch; remote areas 3–7."}</small><small>{vi?"Phí theo địa chỉ · Miễn phí giao tiêu chuẩn từ 5kg":"Fee by address · Free standard delivery from 5kg"}</small></span><Link href="/shipping" aria-label={vi?"Chính sách giao hàng":"Shipping policy"}><ChevronRight size={16} aria-hidden="true"/></Link></div>
        <div className={styles.protection}><ShieldCheck size={18}/><span>{vi?"Đổi trả trong 7 ngày theo điều kiện":"7-day returns subject to conditions"}</span><Link href="/returns" aria-label={vi?"Điều kiện đổi trả":"Return conditions"}><ChevronRight size={16}/></Link></div>
        <section className={styles.choose}>
          <h2>{vi?"Chọn dòng trà":"Choose your tea"}</h2>
          <div className={styles.groups}>{[["all",vi?"Tất cả":"All"],...groups].map(([id,label])=><button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label}</button>)}</div>
          <div className={styles.teas}>{visible.map(p=>{
            const name=retailProductFacts(p,locale).name;
            const lowest=retailOptions(p).filter(o=>o.orderable).reduce((best,o)=>!best||o.price<best.price?o:best,null);
            return <button type="button" key={p.id} aria-label={name} aria-pressed={p.id===selected.id} onClick={()=>choose(p.id)}><Photo key={p.id+p.photoUrl} product={p} name={name} thumb/><span className={styles.teaChoice}>{name}{lowest&&<small>{vi?"Từ ":"From "}{money(lowest.price)}</small>}</span>{p.id===selected.id&&<Check size={13}/>}</button>;
          })}</div>
        </section>
        <section className={styles.choose}>
          <h2>{vi?"Phân loại / Quy cách":"Select pack"}</h2>
          <div className={styles.packs}>{options.map(o=><button type="button" key={o.key} aria-pressed={o.key===active.key} disabled={!o.orderable} onClick={()=>{setPackKey(o.key);setQty(1);setFeedback("");setOffer("single");setMixKeys([]);}}><b>{packLabel(o,locale)}</b><span>{o.price===null?(vi?"Liên hệ":"Ask for price"):money(o.price)}</span>{!o.orderable&&<small>{vi?"Chưa mở bán":"Unavailable"}</small>}{o.key===active.key&&<i className={styles.cornerTick} aria-hidden="true"><Check size={10}/></i>}</button>)}</div>
        </section>
        <section className={styles.offerSection}><h2>{vi?"Chọn gói mua":"Choose your offer"}</h2>
          <button type="button" className={styles.offerCard} aria-pressed={offer==="single"} onClick={()=>{setOffer("single");setFeedback("");}}><span className={styles.radioMark}/><span><b>{vi?"Mua lẻ":"Single tea"}</b><small>{vi?"Chọn số lượng theo nhu cầu":"Choose your quantity"}</small></span><strong>{money(singlePreview.total)}</strong></button>
          <button type="button" className={styles.offerCard} aria-pressed={offer==="mix"} disabled={!hasCombo} onClick={()=>{setOffer("mix");setFeedback("");}}><span className={styles.radioMark}/><span><b>{vi?"Combo 3 gói · Tự chọn":"Choose any 3 packs"}</b><small>{vi?"Gợi ý nhiều dòng trà · Đổi từng gói":"Suggested assortment · Change each pack"}</small></span><strong>{mixBenefits?money(mixBenefits.total):"—"}</strong></button>
          {offer==="mix"&&<div className={styles.mixRows}>{mix.map((key,i)=>{
            const chosen=allOptions.find(o=>o.key===key);
            const name=chosen?retailProductFacts(chosen.product,locale).name:"";
            return <div className={styles.mixItem} key={i}>{chosen&&<Photo key={key} product={chosen.product} name={name} thumb/>}<label><span>{(vi?"Gói ":"Pack ")+(i+1)}{chosen&&<small>{money(chosen.price)}</small>}</span><select aria-label={(vi?"Gói ":"Pack ")+(i+1)} value={key} onChange={event=>{setMixKeys(mix.map((k,j)=>i===j?event.target.value:k));setFeedback("");}}>{allOptions.map(o=><option key={o.key} value={o.key} disabled={!campaignSelection(mix.map((k,j)=>({key:i===j?o.key:k,qty:1})),allOptions)}>{retailProductFacts(o.product,locale).name} · {packLabel(o,locale)} · {money(o.price)}</option>)}</select></label></div>;
          })}<button className={styles.resetCombo} type="button" onClick={()=>{setMixKeys([]);setFeedback("");}}>{vi?"Khôi phục combo gợi ý":"Reset suggested combo"}</button><small>{vi?"Giá combo bằng tổng giá các gói đã chọn, áp dụng ưu đãi đủ điều kiện.":"Combo price uses current pack prices and any eligible discount."}</small></div>}
          {!canBuy&&<p role="alert">{vi?"Combo vượt tồn kho hiện tại. Hãy đổi quy cách hoặc loại trà.":"Selection exceeds available stock. Choose another pack."}</p>}
        </section>
        {offer==="single"&&<div className={styles.quantity}><b>{vi?"Số lượng":"Quantity"}</b><div><button type="button" aria-label={vi?"Giảm số lượng":"Decrease quantity"} disabled={quantity<=1} onClick={()=>setQty(quantity-1)}><Minus size={16}/></button><output>{quantity}</output><button type="button" aria-label={vi?"Tăng số lượng":"Increase quantity"} disabled={quantity>=max} onClick={()=>setQty(quantity+1)}><Plus size={16}/></button></div></div>}
        {canBuy&&<div className={styles.shippingProgress}><div className={styles.offerBenefits}><Truck size={18}/><span>{benefits.freeShippingEligible?(vi?"Đủ điều kiện miễn phí giao tiêu chuẩn":"Eligible for free standard delivery"):(vi?"Thêm "+Number(benefits.toFreeShippingKg.toFixed(3))+" kg trà để đạt miễn phí giao tiêu chuẩn":Number(benefits.toFreeShippingKg.toFixed(3))+" kg more for free standard delivery")}</span></div><div className={styles.progressTrack} role="progressbar" aria-label={vi?"Tiến độ miễn phí giao hàng":"Free delivery progress"} aria-valuemin={0} aria-valuemax={progress.goalKg} aria-valuenow={Math.min(progress.kg,progress.goalKg)}><span style={{width:progress.percent+"%"}}/></div><div className={styles.progressLabels}><span>{Number(progress.kg.toFixed(3))} kg</span><span>{progress.goalKg} kg</span></div>{benefits.unknownTeaWeight&&<small>{vi?"Chỉ tính các quy cách có khối lượng xác định.":"Only known-weight packs count."}</small>}</div>}
        <div className={styles.total}><span>{vi?"Tạm tính tiền hàng":"Estimated merchandise total"}</span><strong>{canBuy?money(benefits.total):"—"}</strong></div>
        {canBuy&&benefits.discount>0&&<p className={styles.saving}>{vi?"Giảm giá theo lượng trà: ":"Volume discount: "}{money(benefits.discount)}</p>}
        {offer==="mix"&&canBuy&&<p className={styles.saving}>{vi?"Trung bình mỗi gói: ":"Average per pack: "}{money(benefits.total/totalPacks)}</p>}
        {canBuy&&<p className={styles.deliveryPrice}>{benefits.freeShippingEligible?(vi?"Giao tiêu chuẩn trong nước: miễn phí":"Standard domestic delivery: free"):(vi?"Chưa gồm phí giao hàng · Báo phí trước khi thanh toán":"Delivery fee not included · Confirmed before payment")}</p>}
        <div className={styles.paymentHint}><Wallet size={16}/><span>{vi?"QR hoặc tiền mặt · Thu hộ khi giao xác nhận theo đơn":"QR or cash · Cash on delivery confirmed per order"}</span></div>
        <div className={styles.actions} data-order-visible={orderVisible}><a href={EVENT_CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer" aria-label={vi?"Chat tư vấn":"Chat"}><MessageCircle size={21}/><small>Chat</small></a><button type="button" disabled={!canAdd} onClick={()=>purchase(false)}>{vi?"Thêm vào giỏ":"Add to cart"}</button><button type="button" disabled={!canBuy} onClick={()=>purchase(true)}>{vi?"Mua ngay":"Buy now"}<small>{canBuy?money(benefits.total):"—"}</small></button></div>
        {feedback&&<p role="status" className={styles.feedback}>{feedback} <button type="button" onClick={openCart}>{vi?"Xem giỏ":"View cart"}</button></p>}
        <p className={styles.disclaimer}>{vi?"Mua ngay chuyển đến form đặt hàng với các gói đã chọn. Phí giao và phương thức thanh toán được xác nhận trước khi trả tiền.":"Buy now moves to the order form with your selected packs. Delivery charges and payment method are confirmed before payment."}</p>
      </div>
    </article>
    <section className={styles.trust}><Link href="/returns"><ShieldCheck size={22}/><span>{vi?"Hỗ trợ đổi trả":"Return support"}</span><small>{vi?"7 ngày · Có điều kiện":"7 days · Conditions apply"}</small></Link><Link href="/shipping"><Truck size={22}/><span>{vi?"Giao hàng toàn quốc":"Domestic delivery"}</span><small>{vi?"Theo chính sách giao nhận":"Delivery policy"}</small></Link><a href={"tel:"+EVENT_CONTACT.phone}><Phone size={22}/><span>{EVENT_CONTACT.phoneLabel}</span><small>{vi?"Liên hệ trực tiếp":"Contact the house"}</small></a></section>
    <nav className={styles.sectionNav} aria-label={vi?"Nội dung trang":"Page sections"}><a href="#tea-selection">{vi?"Chọn trà":"Tea selection"}</a><a href="#campaign-details">{vi?"Mô tả":"Details"}</a><a href="#campaign-benefits">{vi?"Ưu đãi":"Benefits"}</a><a href="#campaign-order">{vi?"Đặt hàng":"Order"}</a></nav>
    <section id="campaign-details" className={styles.detail}><h2>{vi?"Về dòng trà đang chọn":"About this tea"}</h2><h3>{facts.name}</h3>{facts.note&&<p>{facts.note}</p>}{notes.length>0&&<div className={styles.noteTags}>{notes.map((note,i)=><span key={i}>{note}</span>)}</div>}{characteristics&&<div className={styles.tasteGuide}><div><Coffee size={20}/><span><b>{vi?"Sắc thái":"Character"}</b><small>{characteristics.feeling}</small></span></div><div><Clock3 size={20}/><span><b>{vi?"Thưởng trà khi nào":"When to enjoy"}</b><small>{characteristics.moment}</small></span></div><div><Leaf size={20}/><span><b>{vi?"Gợi ý thưởng thức":"How to enjoy"}</b><small>{characteristics.serving}</small></span></div></div>}{facts.brew&&<div className={styles.brewGuide}><h3>{vi?"Hướng dẫn pha":"Brewing guide"}</h3><p>{facts.brew}</p></div>}<Link href={retailProductHref(selected.id,locale)}>{vi?"Xem chi tiết nguồn gốc và cách pha":"Read more about origin and brewing"} <ChevronRight size={16}/></Link></section>
    {approvedReviews.length>0&&<section className={styles.detail}><h2>{vi?"Khách hàng nói về Trà Hoàng Long":"What customers say about Hoang Long tea"}</h2>{approvedReviews.map(review=><figure key={review.id}><blockquote>{review.quote}</blockquote><figcaption>{review.displayName} · {review.productName}</figcaption></figure>)}</section>}
    <section id="campaign-benefits" className={styles.detail}><h2>{vi?"Ưu đãi theo lượng trà":"Tea quantity benefits"}</h2><div className={styles.tiers}>{[[RETAIL_VOLUME_POLICY.freeShippingGrams/1000,vi?"Miễn phí giao tiêu chuẩn":"Free standard delivery"],...RETAIL_VOLUME_POLICY.tiers.map(tier=>[tier.grams/1000,"-"+tier.percent+"%"])].map(([kg,benefit])=><div key={kg}><b>{kg}kg+</b><span>{benefit}</span></div>)}</div><p>{vi?"Áp dụng cho trà có khối lượng xác định. Chiết khấu cao nhất đủ điều kiện được tính tự động khi đặt hàng.":"Applies to eligible tea of known weight; the highest applicable discount is calculated at checkout."}</p></section>
    <section id="campaign-order" className={styles.orderSection}><div className={styles.orderLead}><span>{vi?"ĐƠN HÀNG CỦA BẠN":"YOUR ORDER"}</span><b>{totalPacks} {vi?"gói":"packs"} · {canBuy?money(benefits.total):"—"}</b><a href="#tea-selection">{vi?"Thay đổi":"Edit"}</a></div><RetailCheckoutDrawer locale={locale} inlineLines={resolved?.lines||[]} onOrder={onOrder}/></section>
    <RetailCampaignFAQ locale={locale}/>
    <footer className={styles.bottom}><Link href="/shop">{vi?"Xem cửa hàng trà":"Browse tea shop"}</Link><span>Trà Hoàng Long</span></footer>
  </div>;
}
