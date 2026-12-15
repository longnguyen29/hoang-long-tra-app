"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Minus, Plus, ShoppingBag, Truck, X, MapPin, ChevronRight, Gift } from "lucide-react";
import { GIFT_LIMITS, composeGiftNote, isGiftProduct } from "@/lib/gift-sets";
import { useDialogFocus } from "@/components/hooks/useDialogFocus";
import { RETAIL_CART_MAX } from "@/lib/retail-cart";
import { retailOptions } from "@/lib/retail-catalog";
import { retailVolumeBenefits } from "@/lib/retail-volume-policy";
import { validRetailContact } from "@/lib/retail-checkout";
import { VIETNAM_PROVINCES, formatRetailAddress } from "@/lib/retail-address";
import { sellingUnitLabel } from "@/lib/selling-units";
import { useRetailCart } from "./RetailCartProvider";
import RetailVolumeOffer from "./RetailVolumeOffer";
import styles from "./TeaShop.module.css";

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const money = value => currency.format(value);
const emptyAddress = { province: "", ward: "", street: "", legacy: "" };
const emptyGift = { message: "", sender: "", forSomeoneElse: false, recipientName: "", recipientPhone: "", deliveryDate: "", hidePrice: true };
const emptyCustomer = { name: "", contact: "", address: "", tax: "", note: "", payment: "qr", consent: false };

function CartLine({ line, locale, changeQuantity, selected, toggle }) {
  const vi = locale === "vi";
  const name = line.product.name?.[locale] || line.product.name?.vi || line.product.name?.en;
  const pack = line.displayWeight || line.weight || (line.unit === "kg" ? "" : line.product.packSize) || sellingUnitLabel(line.unit, locale);
  const max = Math.min(RETAIL_CART_MAX, line.stock ?? RETAIL_CART_MAX);
  const [input, setInput] = useState(null);
  function commit() {
    const value = Number(input);
    if (input !== null && Number.isInteger(value) && value >= 1) changeQuantity(line.key, Math.min(value, max) - line.qty);
    setInput(null);
  }
  return <li className={styles.cartLine}>
    <input className={styles.lineCheckbox} type="checkbox" checked={selected} onChange={toggle} aria-label={vi ? `Chọn ${name} ${pack}` : `Select ${name} ${pack}`} />
    <div className={styles.cartImage} aria-hidden="true">
      {line.product.photoUrl
        ? <img src={line.product.photoUrl} alt="" loading="lazy" style={{objectPosition: line.product.photoPosition || undefined}} />
        : <ShoppingBag size={20} />}
    </div>
    <div className={styles.itemDetails}>
      <strong>{name}</strong>
      <small>{pack} · {money(line.price)}/{sellingUnitLabel(line.unit, locale)}</small>
      <div className={styles.itemControls}>
        <div className={styles.stepper}>
          <button type="button" disabled={line.qty <= 1} onClick={() => changeQuantity(line.key, -1)} aria-label={vi ? `Bớt ${name}` : `Remove one ${name}`}><Minus size={16} aria-hidden="true" /></button>
          <input type="text" inputMode="numeric" aria-label={vi ? `Số lượng ${name} ${pack}` : `Quantity of ${name} ${pack}`} value={input ?? line.qty}
            onChange={event => { if (/^\d{0,4}$/.test(event.target.value)) setInput(event.target.value); }} onBlur={commit}
            onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } }} />
          <button type="button" disabled={line.qty >= max} onClick={() => changeQuantity(line.key, 1)} aria-label={vi ? `Thêm ${name}` : `Add one ${name}`}><Plus size={16} aria-hidden="true" /></button>
        </div>
        <button className={styles.removeItem} type="button" onClick={() => changeQuantity(line.key, -line.qty)} aria-label={vi ? `Xóa ${name} khỏi giỏ hàng` : `Remove ${name} from cart`}>{vi ? "Xóa" : "Remove"}</button>
      </div>
    </div>
    <b className={styles.lineTotal}>{money(line.price * line.qty)}</b>
  </li>;
}

function Summary({ benefits, vi }) {
  const free = benefits.freeShippingEligible;
  return <dl className={styles.priceSummary}>
    <div><dt>{vi ? "Tiền hàng" : "Items subtotal"}</dt><dd>{money(benefits.subtotal)}</dd></div>
    {benefits.discount > 0 && <div className={styles.savings}><dt>{vi ? `Ưu đãi trà ${benefits.percent}%` : `Tea discount ${benefits.percent}%`}</dt><dd>−{money(benefits.discount)}</dd></div>}
    <div><dt>{vi ? "Phí giao hàng" : "Delivery"}</dt>
      <dd>{free ? (vi ? "Miễn phí giao tiêu chuẩn trong nước" : "Free standard delivery in Vietnam") : (vi ? "Xác nhận theo địa chỉ" : "Confirmed after address review")}</dd></div>
  </dl>;
}

export default function RetailCheckoutDrawer({ locale, lines: cartLines = [], onOrder, inlineLines = null }) {
  const embedded = inlineLines !== null;
  const vi = locale === "vi";
  const { cartOpen: overlayOpen, setCartOpen, checkoutRequested, directCheckout, products, catalogStatus, cartAdjusted, changeQuantity, retailPartner, partnerCandidate, referralStatus, confirmRetailPartner, clearRetailPartner } = useRetailCart();
  const cartOpen = embedded || overlayOpen;
  const [view, setView] = useState(embedded ? "delivery" : "cart");
  const [excluded, setExcluded] = useState([]);
  const direct = embedded || Boolean(directCheckout);
  const selectedLines = embedded ? inlineLines : direct ? products.flatMap(retailOptions).filter(option => directCheckout[option.key] && option.orderable).map(option => ({ ...option, qty: directCheckout[option.key] })) : cartLines.filter(line => !excluded.includes(line.key));
  const lines = selectedLines;
  const cart = Object.fromEntries(lines.map(line => [line.key, line.qty]));
  const benefits = retailVolumeBenefits(lines);
  const allSelected = cartLines.length > 0 && cartLines.every(line => !excluded.includes(line.key));
  const selectedCount = lines.reduce((sum,line) => sum + line.qty, 0);
  const toggleLine = key => setExcluded(current => current.includes(key) ? current.filter(item => item !== key) : [...current,key]);
  const [customer, setCustomer] = useState(emptyCustomer);
  const [gift, setGift] = useState(emptyGift);
  const hasGift = lines.some(line => isGiftProduct(line.product));
  const setGiftField = (key, value) => setGift(current => ({ ...current, [key]: value }));
  const [addressMode, setAddressMode] = useState(vi ? "structured" : "manual");
  const [addressDraft, setAddressDraft] = useState(emptyAddress);
  const [addressSnapshot, setAddressSnapshot] = useState(null);
  const [provinceQuery, setProvinceQuery] = useState("");
  const address = addressMode === "structured" ? formatRetailAddress(addressDraft) : customer.address.trim();
  const updateAddress = (key, value) => setAddressDraft(current => ({ ...current, [key]: value }));
  const [partnerConsent, setPartnerConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef(null);
  const body = useRef(null);
  const title = useRef(null);
  const attempt = useRef(null);
  const inFlight = useRef(false);
  const formId = useId();
  const headingId = useId();
  const errorRef = useRef(null);
  const titleView = useRef("cart");
  const canCheckout = catalogStatus === "ready" && lines.length > 0;
  const editingAddress = canCheckout && ["address", "province"].includes(view);
  const checkingOut = canCheckout && (embedded || view === "delivery");
  const addressReady = Boolean(customer.name.trim() && validRetailContact(customer.contact) && address);
  function editAddress() {
    setAddressSnapshot({ customer, addressDraft, addressMode });
    setView("address");
    setError("");
  }
  function cancelAddress() {
    if (addressSnapshot) {
      setCustomer(addressSnapshot.customer);
      setAddressDraft(addressSnapshot.addressDraft);
      setAddressMode(addressSnapshot.addressMode);
    }
    setAddressSnapshot(null);
    setView("delivery");
    setError("");
  }
  function saveAddress(event) {
    event.preventDefault();
    if (!validRetailContact(customer.contact)) {
      setError(vi ? "Nhập số điện thoại hoặc email hợp lệ để Hoàng Long liên hệ giao hàng." : "Enter a valid phone number or email for delivery.");
      return;
    }
    if (!addressReady) {
      setError(vi ? "Kiểm tra họ tên, số điện thoại hoặc email và địa chỉ nhận hàng." : "Check the recipient name, contact and delivery address.");
      return;
    }
    setAddressSnapshot(null);
    setView("delivery");
    setError("");
  }
  const referralReady = !partnerCandidate && !["loading", "unavailable", "choice"].includes(referralStatus) && (!retailPartner || partnerConsent);

  function close() {
    if (!inFlight.current) {
      if (addressSnapshot) { setCustomer(addressSnapshot.customer); setAddressDraft(addressSnapshot.addressDraft); setAddressMode(addressSnapshot.addressMode); setAddressSnapshot(null); }
      titleView.current = "cart";
      setCartOpen(false);
      setView("cart");
    }
  }
  function goBack() {
    if (inFlight.current) return;
    if (view === "province") setView("address");
    else if (view === "address") cancelAddress();
    else if (checkingOut && !direct) setView("cart");
    else close();
  }
  useDialogFocus(dialog, !embedded && cartOpen, goBack);

  useEffect(() => {
    if (embedded || !cartOpen) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = previous; };
  }, [cartOpen, embedded]);

  useEffect(() => {
    if (embedded || !cartOpen || titleView.current === view) return;
    titleView.current = view;
    body.current?.scrollTo({ top: 0 });
    title.current?.focus({ preventScroll: true });
  }, [cartOpen, view, embedded]);

  useEffect(() => {
    if (!embedded && cartOpen && checkoutRequested) setView("delivery");
  }, [cartOpen, checkoutRequested, embedded]);

  useEffect(() => setPartnerConsent(false), [retailPartner?.slug, retailPartner?.revision]);
  useEffect(() => { if (error && cartOpen && checkingOut) errorRef.current?.focus(); }, [error, cartOpen, checkingOut]);

  function setField(key, value) {
    setCustomer(current => ({ ...current, [key]: value }));
    if (key === "contact" && validRetailContact(value)) setError(current => current === (vi ? "Nhập số điện thoại hoặc email hợp lệ để Hoàng Long liên hệ giao hàng." : "Enter a valid phone number or email for delivery.") ? "" : current);
  }

  async function submit(event) {
    event.preventDefault();
    if (inFlight.current || !canCheckout) return;
    if (!addressReady) {
      if (!embedded) { editAddress(); return; }
      setError(!validRetailContact(customer.contact) ? (vi ? "Nhập số điện thoại hoặc email hợp lệ để Hoàng Long liên hệ giao hàng." : "Enter a valid phone number or email for delivery.") : (vi ? "Kiểm tra họ tên và địa chỉ nhận hàng." : "Check name and delivery address.")); return;
    }
    if (!referralReady || !customer.consent) {
      setError(vi ? "Kiểm tra thông tin giao hàng và các lựa chọn đồng ý rồi thử lại." : "Check the delivery details and consent before placing your order.");
      return;
    }
    if (!validRetailContact(customer.contact)) {
      setError(vi ? "Nhập số điện thoại hoặc email hợp lệ để Hoàng Long liên hệ giao hàng." : "Enter a valid phone number or email for delivery.");
      return;
    }
    let giftNote = "";
    if (hasGift) {
      try { giftNote = composeGiftNote(gift, customer.note); }
      catch { setError(vi ? "Kiểm tra lại lời chúc và ngày giao quà." : "Check the gift message and delivery date."); return; }
    }
    inFlight.current = true;
    setSending(true);
    setError("");
    const checkout = {
      cart,
      expectedTotal: benefits.total,
      expectedLines: lines.map(line => ({ key: line.key, price: line.price, unit: line.unit, weight: line.weight, packing: line.product.packSize || "" })),
      customer: { ...customer, address, note: hasGift ? giftNote : customer.note },
      partner: retailPartner ? { slug: retailPartner.slug, revision: retailPartner.revision, consent: partnerConsent } : null,
    };
    const signature = JSON.stringify(checkout);
    if (attempt.current?.signature !== signature) attempt.current = { signature, requestId: crypto.randomUUID() };
    try {
      const response = await fetch("/api/retail-order", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...checkout, requestId: attempt.current.requestId }),
      });
      const result = await response.json();
      if (!response.ok || !result.orderId) throw new Error(result.error || "order_failed");
      attempt.current = null;
      setCustomer(emptyCustomer);
      setAddressDraft(emptyAddress);
      setAddressMode(vi ? "structured" : "manual");
      setView("cart");
      onOrder({ id: result.orderId, total: result.total }, cart, direct);
    } catch (problem) {
      const changed = ["cart_changed", "out_of_stock", "price_changed"].includes(problem.message);
      if (changed) setError(vi ? "Giá, quy cách hoặc tồn kho đã thay đổi. Tải lại trang rồi kiểm tra giỏ hàng." : "A price, pack or stock level changed. Refresh and review your cart.");
      else if (problem.message === "retail_partner_unavailable") setError(vi ? "Người giới thiệu hiện không khả dụng. Hãy mua trực tiếp hoặc mở lại liên kết giới thiệu." : "The introducer is unavailable. Buy directly or reopen their referral link.");
      else if (problem.message === "checkout_retry_conflict") setError(vi ? "Đơn này trùng với một yêu cầu trước đó. Liên hệ Hoàng Long để kiểm tra trước khi đặt lại." : "This order conflicts with an earlier attempt. Contact Hoàng Long before placing it again.");
      else if (["invalid_checkout", "invalid_partner_contact", "partner_consent_required"].includes(problem.message)) setError(vi ? "Kiểm tra thông tin giao hàng và các lựa chọn đồng ý, rồi thử lại." : "Check your delivery details and consent, then try again.");
      else setError(vi ? "Chưa xác nhận được đơn. Giỏ hàng vẫn được giữ. Thử lại với cùng thông tin hoặc liên hệ Hoàng Long để kiểm tra." : "We couldn’t confirm the order. Your cart is saved. Retry with the same details or contact Hoàng Long to check.");
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }

  if (!cartOpen) return null;
  const paymentChoices = [
    ["qr", vi ? "Chuyển khoản QR" : "QR bank transfer", vi ? "Chuyển khoản theo hướng dẫn sau khi xác nhận đơn." : "Transfer using the instructions in your order confirmation."],
    ["cash", vi ? "Tiền mặt / Thu hộ khi giao (nếu được xác nhận)" : "Cash / cash on delivery (if confirmed)", vi ? "Hoàng Long xác nhận thu hộ khi giao hoặc nhận tại kho theo từng đơn." : "Hoang Long confirms cash collection on delivery or at the warehouse for each order."],
  ];
  const blockedReferral = !retailPartner && !referralReady;
  const addressFields = <>
              <label>{vi ? "Họ tên người nhận" : "Recipient name"}<input required maxLength={180} autoComplete="shipping name" value={customer.name} onChange={event => setField("name", event.target.value)} /></label>
              <label>{vi ? "Số điện thoại hoặc email" : "Phone or email"}<input required maxLength={240} inputMode={customer.contact.includes("@")?"email":"tel"} autoComplete="section-delivery tel" autoCapitalize="none" placeholder={vi ? "Ví dụ: 0912 345 678" : "Phone for delivery (preferred)"} value={customer.contact} onChange={event => setField("contact", event.target.value)} /></label>
              <div className={styles.addressMode}>
                <b>{vi ? "Địa chỉ giao hàng" : "Delivery address"}</b>
                <button type="button" className={styles.textButton} onClick={() => {
                  if (addressMode === "structured") {
                    setField("address", address || [addressDraft.street, addressDraft.ward, addressDraft.province, addressDraft.legacy].filter(Boolean).join(", "));
                    setAddressMode("manual");
                  } else {
                    // Preserve a pasted address by letting the buyer edit it as one field.
                    // Structured mode can safely be restored only when no manual text exists.
                    if (customer.address.trim()) return;
                    setAddressMode("structured");
                  }
                }} disabled={addressMode === "manual" && Boolean(customer.address.trim())}>{addressMode === "structured" ? (vi ? "Nhập địa chỉ cũ hoặc tự nhập" : "Enter address manually") : (vi ? "Chọn tỉnh/thành" : "Select a Vietnamese province")}</button>
              </div>
              {addressMode === "structured" ? <>
                {embedded ? <label>{vi ? "Tỉnh / Thành phố" : "Province / city"}<select required value={addressDraft.province} onChange={event => setAddressDraft(current => ({ ...current, province:event.target.value, ward:current.province === event.target.value ? current.ward : "" }))}><option value="">{vi?"Chọn tỉnh / thành phố":"Choose province"}</option>{VIETNAM_PROVINCES.map(name=><option key={name} value={name}>{name}</option>)}</select></label> : <button type="button" className={styles.addressLink} onClick={() => { setProvinceQuery(""); setView("province"); }}><span>{vi ? "Tỉnh / Thành phố" : "Province / city"}</span><b>{addressDraft.province || (vi ? "Chọn" : "Select")}</b><ChevronRight size={18}/></button>}
                <label>{vi ? "Xã / Phường / Đặc khu" : "Ward / commune"}<input required maxLength={180} autoComplete="shipping address-level2" value={addressDraft.ward} onChange={event => updateAddress("ward", event.target.value)} placeholder={vi ? "Tên xã, phường hoặc đặc khu" : "Ward or commune name"} /></label>
                <label>{vi ? "Số nhà, đường, thôn/xóm" : "Street / house number"}<textarea required rows={2} maxLength={600} autoComplete="shipping street-address" value={addressDraft.street} onChange={event => updateAddress("street", event.target.value)} /></label>
                <details className={styles.optionalFields}><summary>{vi ? "Bổ sung địa chỉ cũ (nếu cần)" : "Add former address (optional)"}</summary><label>{vi ? "Địa chỉ cũ" : "Former address"}<input maxLength={180} value={addressDraft.legacy} onChange={event => updateAddress("legacy", event.target.value)} placeholder={vi ? "Tên xã, huyện, tỉnh cũ" : "Former locality"} /></label></details>
              </> : <label>{vi ? "Địa chỉ đầy đủ" : "Full address"}<textarea required rows={3} maxLength={1000} autoComplete="shipping street-address" placeholder={vi ? "Số nhà, đường/thôn, xã/phường, huyện cũ (nếu có), tỉnh/thành" : "Street, locality, province and country"} value={customer.address} onChange={event => setField("address", event.target.value)} /></label>}


  </>;
  return <div className={embedded ? styles.inlineCheckout : styles.overlay} onClick={event => { if (!embedded && event.target === event.currentTarget) close(); }}>
    <aside ref={dialog} tabIndex={-1} className={`${styles.drawer}${embedded ? ` ${styles.embeddedDrawer}` : ""}`} data-checkout={checkingOut || editingAddress} role={embedded ? "region" : "dialog"} aria-modal={embedded ? undefined : "true"} aria-labelledby={headingId}>
      <header className={styles.drawerHead}>
        {!embedded && (checkingOut || editingAddress) && <button type="button" disabled={sending} onClick={goBack} aria-label={vi ? "Quay lại" : "Back"}><ArrowLeft size={20} aria-hidden="true" /></button>}
        <h2 id={headingId} ref={title} tabIndex={-1}>{embedded ? (vi ? "ĐẶT HÀNG NGAY" : "ORDER NOW") : view === "province" ? (vi ? "Chọn tỉnh / thành phố" : "Select province") : view === "address" ? (vi ? "Địa chỉ nhận hàng" : "Delivery address") : checkingOut ? (vi ? "Thanh toán" : "Checkout") : (vi ? "Giỏ hàng" : "Cart")}</h2>
        {!embedded && <button type="button" disabled={sending} onClick={close} aria-label={vi ? "Đóng giỏ hàng" : "Close cart"}><X size={20} aria-hidden="true" /></button>}
      </header>
      <div ref={body} className={styles.drawerBody}>
        {!embedded && cartAdjusted && <p className={styles.cartNotice} role="status">{vi ? "Giỏ hàng đã cập nhật theo quy cách và tồn kho hiện tại." : "Your cart has been updated to match current packs and stock."}</p>}
        {catalogStatus === "error" ? <div className={styles.empty} role="alert"><p>{vi ? "Chưa kiểm tra được giỏ hàng." : "We couldn’t check your cart."}</p><button type="button" onClick={() => window.location.reload()}>{vi ? "Tải lại trang" : "Reload page"}</button></div>
          : catalogStatus !== "ready" ? <p role="status">{vi ? "Đang kiểm tra giỏ hàng…" : "Checking your cart…"}</p>
          : embedded && !canCheckout ? <p className={styles.cartNotice}>{vi?"Chọn gói trà còn hàng ở phía trên để đặt hàng.":"Choose an available pack above to order."}</p>
          : !(direct ? lines.length : cartLines.length) ? <div className={styles.empty}><ShoppingBag size={28} aria-hidden="true" /><b>{vi ? "Giỏ hàng đang trống" : "Your cart is empty"}</b><button type="button" onClick={close}>{vi ? "Tiếp tục chọn trà" : "Continue shopping"}</button></div>
          : view === "province" ? <section className={styles.provinceList}>
            <input aria-label={vi ? "Tìm tỉnh / thành phố" : "Search province"} placeholder={vi ? "Tìm kiếm" : "Search"} value={provinceQuery} onChange={event => setProvinceQuery(event.target.value)}/>
            {VIETNAM_PROVINCES.filter(name => name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/gi,"d").toLowerCase().includes(provinceQuery.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/gi,"d").toLowerCase())).map(name => <button type="button" key={name} onClick={() => { setAddressDraft(current => ({ ...current, province:name, ward:current.province === name ? current.ward : "" })); setView("address"); }}>{name}{addressDraft.province === name && <Check size={18}/>}</button>)}
          </section> : view === "address" ? <form id={formId} className={styles.checkout} onSubmit={saveAddress}><section className={styles.checkoutSection}>
              {addressFields}
            {error && <p role="alert" className={styles.error}>{error}</p>}
          </section></form> : checkingOut ? <form id={formId} className={styles.checkout} onSubmit={submit}>
            <section className={styles.checkoutSection}>
              <h3 className={styles.sectionTitle}><span aria-hidden="true">⌖</span>{vi ? "Địa chỉ nhận hàng" : "Delivery address"}</h3>
              {embedded ? addressFields : <button type="button" className={styles.addressSummary} onClick={editAddress}><MapPin size={22} aria-hidden="true"/><span>{addressReady ? <><b>{customer.name} <small>{customer.contact}</small></b><span>{address}</span></> : <><b>{vi ? "Thêm địa chỉ nhận hàng" : "Add delivery address"}</b><small>{vi ? "Họ tên, số điện thoại và địa chỉ" : "Name, contact and address"}</small></>}</span><ChevronRight size={19} aria-hidden="true"/></button>}
              <p className={styles.addressHint}>{vi ? "Chưa cần thanh toán lúc gửi đơn. Hoàng Long sẽ xác nhận phí giao và cách thanh toán." : "Hoàng Long confirms your address, delivery method and costs before payment."}</p>
            </section>
            {hasGift && <section className={`${styles.checkoutSection} ${styles.giftSection}`}>
              <h3 className={styles.sectionTitle}><Gift size={18} aria-hidden="true"/>{vi ? "Gửi quà" : "Gift details"}</h3>
              <label>{vi ? "Lời chúc gửi kèm hộp quà" : "Card message sent with the box"}
                <textarea rows={3} maxLength={GIFT_LIMITS.message} value={gift.message} placeholder={vi ? "Vd. Kính chúc gia đình năm mới an khang." : "e.g. Wishing you a peaceful new year."} onChange={event => setGiftField("message", event.target.value)} />
                <small>{gift.message.length}/{GIFT_LIMITS.message}</small></label>
              <label>{vi ? "Ký tên" : "Signed by"}<input maxLength={GIFT_LIMITS.sender} value={gift.sender} onChange={event => setGiftField("sender", event.target.value)} /></label>
              <label className={styles.giftCheck}><input type="checkbox" checked={gift.forSomeoneElse} onChange={event => setGiftField("forSomeoneElse", event.target.checked)} />
                <span>{vi ? "Giao thẳng tới người nhận (địa chỉ ở trên là của người nhận)" : "Deliver straight to the recipient (the address above is theirs)"}</span></label>
              {gift.forSomeoneElse && <div className={styles.giftPair}>
                <label>{vi ? "Tên người nhận" : "Recipient name"}<input maxLength={GIFT_LIMITS.recipientName} value={gift.recipientName} onChange={event => setGiftField("recipientName", event.target.value)} /></label>
                <label>{vi ? "SĐT người nhận" : "Recipient phone"}<input inputMode="tel" maxLength={GIFT_LIMITS.recipientPhone} value={gift.recipientPhone} onChange={event => setGiftField("recipientPhone", event.target.value)} /></label>
              </div>}
              <label>{vi ? "Ngày muốn giao (không bắt buộc)" : "Preferred delivery date (optional)"}<input type="date" min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} value={gift.deliveryDate} onChange={event => setGiftField("deliveryDate", event.target.value)} /></label>
              <label className={styles.giftCheck}><input type="checkbox" checked={gift.hidePrice} onChange={event => setGiftField("hidePrice", event.target.checked)} />
                <span>{vi ? "Không ghi giá trên phiếu giao" : "No prices on the delivery slip"}</span></label>
            </section>}
            <section className={styles.checkoutSection}>
              <h3 className={styles.sectionTitle}><ShoppingBag size={18} aria-hidden="true"/>Trà Hoàng Long</h3>
              <ul className={styles.checkoutProducts}>{lines.map(line => <li key={line.key}>
                <div className={styles.cartImage}>{line.product.photoUrl ? <img src={line.product.photoUrl} alt="" /> : <ShoppingBag size={20} aria-hidden="true"/>}</div>
                <div><b>{line.product.name?.[locale] || line.product.name?.vi || line.product.name?.en}</b><small>{vi ? "Phân loại: " : "Variant: "}{line.displayWeight || line.weight || sellingUnitLabel(line.unit, locale)}</small><span>{money(line.price)}</span></div><small>×{line.qty}</small>
              </li>)}</ul>
              <div className={styles.shippingRow}><Truck size={18} aria-hidden="true"/><div><b>{vi ? "Phương thức vận chuyển" : "Delivery method"}</b><small>{benefits.freeShippingEligible ? (vi ? "Miễn phí giao tiêu chuẩn trong nước" : "Free standard domestic delivery") : (vi ? "Xác nhận phí theo địa chỉ" : "Fee confirmed by address")}</small></div></div>
              <details className={styles.optionalFields}>
                <summary>{vi ? "Thêm ghi chú hoặc mã số thuế" : "Add a note or tax number"}</summary>
                <label>{vi ? "Ghi chú" : "Order note"}<textarea rows={2} maxLength={3000} value={customer.note} onChange={event => setField("note", event.target.value)} /></label>
                <label>{vi ? "Mã số thuế" : "Tax number"}<input maxLength={80} value={customer.tax} onChange={event => setField("tax", event.target.value)} /></label>
              </details>
            </section>
            <fieldset className={styles.payment}><legend>{vi ? "Phương thức thanh toán" : "Payment method"}</legend>
              {paymentChoices.map(([id, label, detail]) => <label key={id} data-selected={customer.payment === id}>
                <input type="radio" name="payment" checked={customer.payment === id} onChange={() => setField("payment", id)} />
                <span><b>{label}</b><small>{detail}</small></span>
              </label>)}
            </fieldset>
            <section className={styles.checkoutSection}>
              <h3>{vi ? "Tóm tắt đơn" : "Order summary"}</h3>

              <Summary benefits={benefits} vi={vi} />
              <label className={styles.consent}><input type="checkbox" required checked={customer.consent} onChange={event => setField("consent", event.target.checked)} /><span>{vi ? "Tôi đồng ý cho Hoàng Long dùng thông tin trên để xử lý và giao đơn hàng." : "I agree that Hoàng Long may use these details to fulfil my order."}</span></label>
              {retailPartner && <div className={styles.partnerConsent}>
                <label className={styles.consent}><input type="checkbox" required checked={partnerConsent} onChange={event => setPartnerConsent(event.target.checked)} /><span>{vi
                  ? `Tôi đồng ý chia sẻ tên, liên hệ và tiến độ đơn với ${retailPartner.display_name} để được hỗ trợ và ghi nhận giới thiệu. Địa chỉ giao hàng và thông tin thanh toán được giữ riêng.`
                  : `I agree to share my name, contact and order progress with ${retailPartner.display_name} for support and referral tracking. Delivery and payment details stay private.`}</span></label>
                <button type="button" className={styles.textButton} onClick={clearRetailPartner}>{vi ? "Mua trực tiếp, không chia sẻ" : "Buy directly without sharing"}</button>
              </div>}
              {blockedReferral && <div className={styles.partnerConsent}>
                <p>{partnerCandidate ? (vi ? `Bạn đang mua qua giới thiệu của ${partnerCandidate.display_name}.` : `You’ve opened a referral from ${partnerCandidate.display_name}.`)
                  : (vi ? "Thông tin giới thiệu chưa xác nhận được." : "The referral has not been confirmed.")}</p>
                {partnerCandidate && <button type="button" className={styles.textButton} onClick={confirmRetailPartner}>{vi ? "Chọn người giới thiệu này" : "Choose this introducer"}</button>}
                <button type="button" className={styles.textButton} onClick={clearRetailPartner}>{vi ? "Mua trực tiếp" : "Buy directly"}</button>
              </div>}
              <nav className={styles.policyLinks} aria-label={vi ? "Chính sách mua hàng" : "Purchase policies"}>
                <Link target="_blank" rel="noopener noreferrer" href="/shipping">{vi ? "Giao nhận" : "Delivery"}</Link>
                <Link target="_blank" rel="noopener noreferrer" href="/returns">{vi ? "Đổi trả" : "Returns"}</Link>
                <Link target="_blank" rel="noopener noreferrer" href="/terms">{vi ? "Điều khoản" : "Terms"}</Link>
                <Link target="_blank" rel="noopener noreferrer" href="/privacy">{vi ? "Quyền riêng tư" : "Privacy"}</Link>
              </nav>
              {error && <p ref={errorRef} tabIndex={-1} className={styles.error} role="alert">{error}</p>}
            </section>
          </form> : <>
            <div className={styles.cartShop}><label><input type="checkbox" checked={allSelected} onChange={() => setExcluded(allSelected ? cartLines.map(line => line.key) : [])} />{vi ? "Tất cả" : "All"}</label><b>Trà Hoàng Long</b></div>
            <ul className={styles.cartItems}>{cartLines.map(line => <CartLine key={line.key} line={line} locale={locale} changeQuantity={changeQuantity} selected={!excluded.includes(line.key)} toggle={() => toggleLine(line.key)} />)}</ul>
            <Summary benefits={benefits} vi={vi} />
            <RetailVolumeOffer benefits={benefits} locale={locale} />
            <p className={styles.deliveryNote}>{benefits.freeShippingEligible ? <Check size={16} aria-hidden="true" /> : <Truck size={16} aria-hidden="true" />}
              {vi ? "Hoàng Long xác nhận phí giao và tổng tiền trước khi bạn thanh toán." : "Hoàng Long confirms delivery costs and the final total before you pay."}</p>
          </>}
      </div>
      {(direct ? canCheckout : catalogStatus === "ready" && cartLines.length > 0) && <footer className={styles.drawerFooter}>
        {view === "address" ? <button className={`${styles.submit} ${styles.fullAction}`} type="submit" form={formId}>{vi ? "Hoàn thành" : "Save address"}</button> : view === "province" ? <button type="button" className={`${styles.submit} ${styles.fullAction}`} onClick={() => setView("address")}>{vi ? "Quay lại địa chỉ" : "Back to address"}</button> : <>
        <div className={styles.total} aria-live="polite"><span>{vi ? "Tạm tính" : "Estimated total"}</span><b>{money(benefits.total)}</b></div>
        {checkingOut
          ? <button key="submit" className={styles.submit} type={embedded || addressReady ? "submit" : "button"} form={formId} onClick={embedded || addressReady ? undefined : editAddress} disabled={sending}>{sending ? (vi ? "Đang gửi đơn…" : "Placing order…") : (vi ? "Đặt hàng" : "Place order")}<ArrowRight size={17} aria-hidden="true" /></button>
          : <button key="continue" className={styles.submit} type="button" disabled={!canCheckout} onClick={event => { event.preventDefault(); setView("delivery"); }}>{vi ? `Mua hàng (${selectedCount})` : `Buy (${selectedCount})`}<ArrowRight size={17} aria-hidden="true" /></button>}
        </>}
      </footer>}
    </aside>
  </div>;
}
