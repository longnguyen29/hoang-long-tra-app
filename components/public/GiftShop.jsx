"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Check, Gift, MessageCircle, Phone, ShoppingBag, Truck, Building2, PenLine } from "lucide-react";
import { EVENT_CONTACT } from "@/lib/event-contact";
import { retailOptions } from "@/lib/retail-catalog";
import { retailVolumeBenefits } from "@/lib/retail-volume-policy";
import { giftContents, isGiftProduct, GIFT_ENQUIRY_NOTE_LIMIT } from "@/lib/gift-sets";
import { trackRetailOrderReceived } from "@/lib/meta-pixel";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { useRetailCart } from "./RetailCartProvider";
import RetailCheckoutDrawer from "./RetailCheckoutDrawer";
import PublicSiteHeader from "./PublicSiteHeader";
import GiftBoxArt from "./GiftBoxArt";
import { OrderReceived } from "./TeaShop";
import shopStyles from "./TeaShop.module.css";
import styles from "./GiftShop.module.css";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const text = (value, locale) => (typeof value === "string" ? value : value?.[locale] || value?.vi || value?.en || "");

const STEPS = {
  vi: [
    [Gift, "Chọn hộp", "Hộp đóng sẵn, hũ trà bên trong. Giá ghi rõ từng hộp."],
    [PenLine, "Viết lời chúc", "Ghi lời chúc, tên người tặng, ngày muốn giao ngay khi đặt."],
    [Truck, "Hoàng Long giao", "Giao tới bạn hoặc thẳng tới người nhận. Phiếu giao không ghi giá."],
  ],
  en: [
    [Gift, "Pick a box", "Pre-packed boxes with tea canisters inside. Every box is priced."],
    [PenLine, "Write the card", "Add your message, who it’s from and a delivery date at checkout."],
    [Truck, "We deliver", "To you or straight to the recipient. No prices on the slip."],
  ],
};

function GiftCard({ product, locale, index, onGive, onAdd }) {
  const vi = locale === "vi";
  const options = retailOptions(product).filter(option => option.price !== null);
  const [key, setKey] = useState(options.find(option => option.orderable)?.key || options[0]?.key);
  const option = options.find(item => item.key === key);
  const contents = giftContents(product);
  const name = text(product.name, locale);
  const soldOut = option && !option.orderable;
  return (
    <article className={styles.set} data-flip={index % 2 === 1 || undefined}>
      <figure className={styles.setMedia}>
        {product.photoUrl
          ? <img src={product.photoUrl} alt={name} loading={index ? "lazy" : "eager"} style={{ objectPosition: product.photoPosition || undefined }} />
          : <GiftBoxArt canisters={contents.filter(item => /hũ|lon|ống|canister|tin|jar/iu.test(item)).length || 3} />}
      </figure>
      <div className={styles.setBody}>
        <h3>{name}</h3>
        {option && <p className={styles.price}>{money.format(option.price)}<small>{vi ? " / hộp" : " / box"}</small></p>}
        {options.length > 1 && <div className={styles.chips} role="radiogroup" aria-label={vi ? "Chọn loại hộp" : "Choose box"}>
          {options.map(item => <button key={item.key} type="button" role="radio" aria-checked={item.key === key} onClick={() => setKey(item.key)}>{item.displayWeight || item.weight || name}</button>)}
        </div>}
        {contents.length > 0 && <div className={styles.inside}>
          <h4>{vi ? "Trong hộp" : "In the box"}</h4>
          <ul>{contents.map(item => <li key={item}><Check size={16} aria-hidden="true" />{item}</li>)}</ul>
        </div>}
        {text(product.notes, locale) && <p className={styles.setNote}>{text(product.notes, locale)}</p>}
        <div className={styles.setActions}>
          <button type="button" className={styles.give} disabled={!option?.orderable} onClick={() => onGive(option)}>
            <Gift size={18} aria-hidden="true" />{soldOut ? (vi ? "Tạm hết hộp" : "Sold out") : (vi ? "Tặng hộp này" : "Give this box")}
          </button>
          <button type="button" className={styles.addLink} disabled={!option?.orderable} onClick={() => onAdd(option)}>
            {vi ? "Thêm vào giỏ" : "Add to cart"}
          </button>
          <a className={styles.addLink} href={`#doanh-nghiep`} data-set={product.id}>{vi ? "Đặt số lượng lớn" : "Order in volume"}</a>
        </div>
      </div>
    </article>
  );
}

function CorporateForm({ gifts, locale, preset }) {
  const vi = locale === "vi";
  const [form, setForm] = useState({ name: "", business: "", contact: "", quantity: "", setId: "", deliveryBy: "", vat: false, logoCard: false, note: "", consent: false, website: "" });
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const requestId = useRef(null);
  const set = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const setId = form.setId || preset || "";

  async function submit(event) {
    event.preventDefault();
    if (state === "sending") return;
    if (!form.consent) { setError(vi ? "Vui lòng đồng ý lưu thông tin để gửi yêu cầu." : "Please agree to save your details."); return; }
    requestId.current ||= crypto.randomUUID();
    setState("sending"); setError("");
    try {
      const response = await fetch("/api/gift-enquiries", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...form, setId, quantity: Number(form.quantity), requestId: requestId.current }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.error || "unavailable");
      setState("sent");
    } catch (failure) {
      setState("idle");
      const code = failure.message;
      setError(code === "invalid_contact" ? (vi ? "Kiểm tra lại số điện thoại hoặc email." : "Check your phone or email.")
        : code === "rate_limited" ? (vi ? "Bạn vừa gửi nhiều yêu cầu. Vui lòng thử lại sau ít phút." : "Too many requests. Please try again shortly.")
        : code === "invalid_request" ? (vi ? "Kiểm tra số hộp, ngày và các ô đã điền." : "Check the quantity, date and fields.")
        : (vi ? "Chưa gửi được. Vui lòng gọi hotline hoặc nhắn Zalo." : "Couldn’t send. Please call or message us on Zalo."));
    }
  }

  if (state === "sent") return <div className={styles.sent} role="status">
    <Check size={22} aria-hidden="true" />
    <div><b>{vi ? "Đã nhận yêu cầu báo giá" : "Quote request received"}</b>
      <p>{vi ? `Hoàng Long sẽ gọi lại theo số ${form.contact} để chốt mẫu hộp, giá theo số lượng và lịch giao.` : `We’ll contact ${form.contact} to confirm the box, volume price and delivery schedule.`}</p></div>
  </div>;

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <label>{vi ? "Họ tên" : "Name"}<input required maxLength={80} value={form.name} onChange={e => set("name", e.target.value)} autoComplete="name" /></label>
      <label>{vi ? "Đơn vị / công ty" : "Organisation"}<input maxLength={120} value={form.business} onChange={e => set("business", e.target.value)} autoComplete="organization" /></label>
      <label>{vi ? "Số điện thoại hoặc email" : "Phone or email"}<input required maxLength={120} value={form.contact} onChange={e => set("contact", e.target.value)} autoComplete="tel" /></label>
      <label>{vi ? "Số hộp" : "Number of boxes"}<input required type="number" inputMode="numeric" min={1} max={100000} value={form.quantity} onChange={e => set("quantity", e.target.value)} /></label>
      <label>{vi ? "Mẫu hộp" : "Box"}<select value={setId} onChange={e => set("setId", e.target.value)}>
        <option value="">{vi ? "Cần tư vấn" : "Need advice"}</option>
        {gifts.map(product => <option key={product.id} value={product.id}>{text(product.name, locale)}</option>)}
      </select></label>
      <label>{vi ? "Cần nhận trước ngày" : "Needed by"}<input type="date" min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} value={form.deliveryBy} onChange={e => set("deliveryBy", e.target.value)} /></label>
      <div className={styles.formChecks}>
        <label><input type="checkbox" checked={form.vat} onChange={e => set("vat", e.target.checked)} />{vi ? "Cần hóa đơn VAT" : "VAT invoice needed"}</label>
        <label><input type="checkbox" checked={form.logoCard} onChange={e => set("logoCard", e.target.checked)} />{vi ? "Muốn thiệp mang tên đơn vị" : "Card with our organisation’s name"}</label>
      </div>
      <label className={styles.wide}>{vi ? "Ghi chú (địa điểm giao, ngân sách…)" : "Notes (delivery points, budget…)"}
        <textarea rows={3} maxLength={GIFT_ENQUIRY_NOTE_LIMIT} value={form.note} onChange={e => set("note", e.target.value)} /></label>
      <input className={styles.trap} tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={e => set("website", e.target.value)} />
      <label className={`${styles.wide} ${styles.consent}`}><input type="checkbox" checked={form.consent} onChange={e => set("consent", e.target.checked)} />
        <span>{vi ? "Tôi đồng ý để Hoàng Long lưu thông tin trên và liên hệ báo giá. " : "I agree that Hoàng Long may save these details and contact me with a quote. "}<Link href="/privacy">{vi ? "Chính sách bảo mật" : "Privacy policy"}</Link></span></label>
      {error && <p className={`${styles.wide} ${styles.error}`} role="alert">{error}</p>}
      <button className={styles.give} disabled={state === "sending"}>{state === "sending" ? (vi ? "Đang gửi…" : "Sending…") : (vi ? "Gửi yêu cầu báo giá" : "Request a quote")}<ArrowRight size={18} aria-hidden="true" /></button>
    </form>
  );
}

export default function GiftShop() {
  const { locale } = useLocale();
  const vi = locale === "vi";
  const { products, cart, catalogStatus, setCartOpen, buyNow, addOption, changeQuantity } = useRetailCart();
  const [complete, setComplete] = useState(null);
  const [preset, setPreset] = useState("");
  const gifts = products.filter(isGiftProduct);
  const lines = products.flatMap(retailOptions).filter(option => cart[option.key] > 0).map(option => ({ ...option, qty: cart[option.key] }));
  const count = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  const benefits = retailVolumeBenefits(lines);

  function receiveOrder(order, purchasedCart, direct) {
    trackRetailOrderReceived(order.id);
    if (!direct) for (const [key, quantity] of Object.entries(purchasedCart)) changeQuantity(key, -quantity);
    setCartOpen(false);
    setComplete(order);
    fetch("/api/notify-order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: order.id }) }).catch(() => {});
  }

  if (complete) return <OrderReceived order={complete} locale={locale} continueHref="/qua-tang" onContinue={() => setComplete(null)} />;

  return (
    <main className={styles.page} data-no-translate onClick={event => { const id = event.target.closest?.("[data-set]")?.dataset.set; if (id) setPreset(id); }}>
      <PublicSiteHeader>
        <button type="button" onClick={() => setCartOpen(true)} className={shopStyles.cartButton} aria-label={vi ? `Mở giỏ hàng có ${count} sản phẩm` : `Open cart with ${count} items`}>
          <ShoppingBag size={19} aria-hidden="true" /><span>{vi ? "Giỏ hàng" : "Cart"}</span><b>{count}</b>
        </button>
      </PublicSiteHeader>

      <section className={styles.hero}>
        <div className={styles.heroText}>
          <p className={styles.eyebrow}>{vi ? "Hộp quà trà Hoàng Long" : "Hoàng Long gift boxes"}</p>
          <h1>{vi ? <>Trao một hộp trà<br/><em>từ núi Hà Giang.</em></> : <>Give a box of tea<br/><em>from the Hà Giang mountains.</em></>}</h1>
          <p className={styles.lead}>{vi
            ? "Hộp đóng sẵn, hũ trà Shan Tuyết bên trong. Kèm lời chúc của bạn, giao tận tay người nhận, phiếu giao không ghi giá."
            : "Pre-packed boxes with Shan Tuyết tea canisters inside. Your message included, delivered to the recipient, no prices on the slip."}</p>
          <div className={styles.heroActions}>
            <a className={styles.give} href="#hop-qua">{vi ? "Chọn hộp quà" : "Choose a box"}<ArrowRight size={18} aria-hidden="true" /></a>
            <a className={styles.ghost} href="#doanh-nghiep"><Building2 size={18} aria-hidden="true" />{vi ? "Đặt cho cơ quan, doanh nghiệp" : "Order for an organisation"}</a>
          </div>
          <p className={styles.contact}>{vi ? "Cần gấp?" : "In a hurry?"} <a href={`tel:${EVENT_CONTACT.phone}`}>{EVENT_CONTACT.phoneLabel}</a> · <a href={EVENT_CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer">Zalo</a></p>
        </div>
        <div className={styles.heroArt}><GiftBoxArt canisters={3} className={styles.heroBox} /></div>
      </section>

      <ol className={styles.steps}>
        {STEPS[vi ? "vi" : "en"].map(([Icon, title, body], i) => <li key={title}><span>{String(i + 1).padStart(2, "0")}</span><Icon size={22} aria-hidden="true" /><b>{title}</b><p>{body}</p></li>)}
      </ol>

      <section id="hop-qua" className={styles.sets} aria-labelledby="sets-title">
        <h2 id="sets-title">{vi ? "Các hộp quà" : "Gift boxes"}</h2>
        {catalogStatus === "loading" ? <p className={styles.muted}>{vi ? "Đang tải hộp quà…" : "Loading gift boxes…"}</p>
          : catalogStatus === "error" ? <p role="alert">{vi ? "Chưa tải được danh mục. Vui lòng tải lại trang." : "Couldn’t load the catalogue. Please reload."}</p>
          : gifts.length ? gifts.map((product, index) => <GiftCard key={product.id} product={product} index={index} locale={locale}
              onGive={option => buyNow(option, 1)} onAdd={option => { addOption(option, 1); setCartOpen(true); }} />)
          : <div className={styles.empty}>
              <GiftBoxArt canisters={2} />
              <div><b>{vi ? "Bộ hộp quà mới đang được đóng gói." : "New gift boxes are being packed."}</b>
                <p>{vi ? "Cần quà cho cơ quan, đối tác hay dịp Tết? Gửi số lượng và ngày cần ở dưới, Hoàng Long gọi lại báo giá." : "Need gifts for partners or Tết? Send the quantity and date below and we’ll call with a quote."}</p>
                <a className={styles.textLink} href="#doanh-nghiep">{vi ? "Gửi yêu cầu báo giá" : "Request a quote"}<ArrowRight size={16} aria-hidden="true" /></a></div>
            </div>}
      </section>

      <section id="doanh-nghiep" className={styles.corporate} aria-labelledby="corp-title">
        <div className={styles.corporateHead}>
          <p className={styles.eyebrow}>{vi ? "Cơ quan · doanh nghiệp" : "Organisations"}</p>
          <h2 id="corp-title">{vi ? "Quà cho đối tác, cán bộ, khách quý" : "Gifts for partners, staff and guests"}</h2>
          <ul className={styles.facts}>
            <li><Check size={16} aria-hidden="true" />{vi ? "Báo giá theo số lượng" : "Volume pricing"}</li>
            <li><Check size={16} aria-hidden="true" />{vi ? "Hóa đơn VAT" : "VAT invoice"}</li>
            <li><Check size={16} aria-hidden="true" />{vi ? "Giao nhiều địa điểm" : "Multiple delivery points"}</li>
            <li><Check size={16} aria-hidden="true" />{vi ? "Thiệp mang tên đơn vị (theo yêu cầu)" : "Organisation card on request"}</li>
          </ul>
          <p className={styles.contact}><Phone size={15} aria-hidden="true" /> <a href={`tel:${EVENT_CONTACT.phone}`}>{EVENT_CONTACT.phoneLabel}</a> · <MessageCircle size={15} aria-hidden="true" /> <a href={EVENT_CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer">Zalo</a></p>
        </div>
        <CorporateForm gifts={gifts} locale={locale} preset={preset} />
      </section>

      <RetailCheckoutDrawer locale={locale} lines={lines} benefits={benefits} onOrder={receiveOrder} />
    </main>
  );
}
