"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useDialogFocus } from "@/components/hooks/useDialogFocus";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronDown, MessageCircle, Minus, PackageCheck, Plus, ReceiptText, ShoppingBag, ChevronRight, X } from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { EVENT_CONTACT } from "@/lib/event-contact";
import { retailOptions, retailProductFacts, retailProductHref, retailStockBadge } from "@/lib/retail-catalog";
import { retailBrewingGuidance } from "@/lib/retail-product-guidance";
import { retailTeaCharacteristics } from "@/lib/retail-tea-characteristics";
import { RETAIL_CART_MAX } from "@/lib/retail-cart";
import { retailOptionGrams, RETAIL_VOLUME_POLICY } from "@/lib/retail-volume-policy";
import { sellingUnitLabel } from "@/lib/selling-units";
import { tradeEnquiryHref } from "@/lib/trade-catalog";
import { useRetailCart } from "./RetailCartProvider";
import RetailTeaComparison from "./RetailTeaComparison";
import RetailTeaBundles from "./RetailTeaBundles";
import ProductSensoryProfile from "@/components/sensory/ProductSensoryProfile";
import {readSensoryProfile,presentSensoryNotes} from "@/lib/tea-sensory-profile";
import { CuratedTeaBadge } from "./CuratedTeaSelection";
import styles from "./RetailProductDetail.module.css";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

const COPY = {
  vi: {
    back: "Tất cả trà", photoMissing: "Ảnh sản phẩm đang được cập nhật", photoError: "Chưa tải được ảnh sản phẩm",
    flavors: "Hương vị", packing: "Chọn quy cách", defaultPack: "Quy cách hiện có", quantity: "Số lượng",
    aboutTea: "Hương vị & đặc điểm", recordedPacking: "Đóng gói",
    less: "Giảm số lượng", more: "Tăng số lượng", add: "Thêm vào giỏ", soldOut: "Tạm hết hàng",
    waiting: "Đang kiểm tra", unavailableAction: "Chưa đặt được", cartFull: "Đã đạt giới hạn",
    requestPrice: "Liên hệ hỏi giá", noPrice: "Giá chưa được niêm yết. Liên hệ Nhà để xác nhận trước khi đặt hàng.",
    viewCart: "Xem giỏ hàng", openCart: count => `Xem giỏ hàng, ${count} sản phẩm`, addedToCart: "Đã thêm vào giỏ",
    added: (quantity, unit) => `Đã thêm ${quantity} ${unit} vào giỏ.`,
    stockLimit: "Bạn đã chọn hết lượng hiện có trong giỏ.", cartLimit: `Mỗi quy cách tối đa ${RETAIL_CART_MAX} đơn vị trong giỏ.`, unavailable: "Quy cách này hiện chưa đặt được.",
    checking: "Đang kiểm tra giá và tồn kho…", loadError: "Chưa kiểm tra được giá và tồn kho. Tải lại trang hoặc liên hệ Nhà.",
    invalidQuantity: `Chọn số lượng nguyên từ 1 đến ${RETAIL_CART_MAX}, trong lượng hàng hiện có.`,
    volumeTitle: "Ưu đãi theo tổng lượng trà", freeShipping: kg => `Từ ${kg} kg: miễn phí giao tiêu chuẩn nội địa.`, volumeTier: (kg, percent) => `Từ ${kg} kg · giảm ${percent}%`, volumeNote: "Cộng dồn trà có khối lượng xác định trong giỏ, không gồm bộ mẫu và sản vật. Áp dụng một mức giảm cao nhất.",
    brewing: "Pha theo cách bạn thích", brewMethods: "Chọn cách pha",
    reassurance: "Giao hàng & hỗ trợ", trustPrice: "Xác nhận phí giao trước khi thanh toán", trustPriceNote: "Hoàng Long báo tổng tiền và phí giao theo địa chỉ. Bạn có thể chọn chuyển khoản QR hoặc tiền mặt khi đặt đơn.",
    trustReturns: "Hỗ trợ khi hàng có vấn đề", trustReturnsNote: "Giao sai, thiếu hoặc hàng lỗi: Nhà tiếp nhận và trao đổi bổ sung, đổi hàng hoặc hoàn tiền theo chính sách. Báo sớm trong 7 ngày để xử lý nhanh; không bắt buộc video mở hộp.",
    trustContact: "Trao đổi trực tiếp với Nhà", trustContactNote: "Cần chọn trà, hỏi cách pha hoặc hỗ trợ đơn hàng? Liên hệ trực tiếp Hoàng Long qua điện thoại hoặc Zalo.", contactZalo: "Nhắn Zalo",
    policies: "Trước khi đặt hàng", shipping: "Thanh toán & giao nhận", returns: "Đổi trả & hoàn tiền",
    terms: "Điều khoản mua hàng", businessTitle: "Mua trà cho quán hoặc doanh nghiệp?",
    businessNote: "Trao đổi mẫu, quy cách và khối lượng. Nhà sẽ xác nhận giá sỉ trong báo giá riêng.",
    quote: "Xin báo giá cho trà này", sample: "Trao đổi mẫu trà", related: "Tiếp tục chọn trà", details: "Xem trà",
  },
  en: {
    back: "All teas", photoMissing: "Product photo is being updated", photoError: "Product photo could not load",
    flavors: "Tasting notes", packing: "Choose a format", defaultPack: "Current format", quantity: "Quantity",
    aboutTea: "Flavour & character", recordedPacking: "Packing",
    less: "Decrease quantity", more: "Increase quantity", add: "Add to cart", soldOut: "Currently sold out",
    waiting: "Checking stock", unavailableAction: "Unavailable", cartFull: "Limit reached",
    requestPrice: "Ask the house for pricing", noPrice: "A price is not listed. Contact the house to confirm before ordering.",
    viewCart: "View cart", openCart: count => `View cart, ${count} items`, addedToCart: "Added to cart",
    added: (quantity, unit) => `Added ${quantity} ${unit} to your cart.`,
    stockLimit: "Your cart already contains the available quantity.", cartLimit: `A maximum of ${RETAIL_CART_MAX} units per format can be added to the cart.`, unavailable: "This format cannot currently be ordered.",
    checking: "Checking price and availability…", loadError: "Price and availability could not be checked. Reload this page or contact the house.",
    invalidQuantity: `Choose a whole quantity from 1 to ${RETAIL_CART_MAX}, within the available stock.`,
    volumeTitle: "Benefits by total tea weight", freeShipping: kg => `From ${kg} kg: free standard domestic delivery.`, volumeTier: (kg, percent) => `${kg} kg or more · ${percent}% off`, volumeNote: "Combines tea with a confirmed weight in your cart, excluding samples and produce. The single highest discount applies.",
    brewing: "Brew it your way", brewMethods: "Choose a brewing method",
    reassurance: "Delivery & support", trustPrice: "Delivery cost confirmed before payment", trustPriceNote: "Hoàng Long confirms the total and delivery cost for your address. Choose QR bank transfer or cash when you place your order.",
    trustReturns: "Support for order problems", trustReturnsNote: "For wrong, missing or faulty goods, the house reviews replacement, correction or refund under the returns policy. Report promptly within 7 days for faster handling; an unboxing video is not required.",
    trustContact: "Speak directly with the house", trustContactNote: "Need help choosing tea, brewing or checking an order? Contact Hoàng Long directly by phone or Zalo.", contactZalo: "Message on Zalo",
    policies: "Before ordering", shipping: "Payment & delivery (Vietnamese)", returns: "Returns & refunds (Vietnamese)",
    terms: "Purchase terms (Vietnamese)", businessTitle: "Buying for a café or business?",
    businessNote: "Discuss samples, packing and volume. The house confirms wholesale pricing in a separate quotation.",
    quote: "Request a quote for this tea", sample: "Discuss tea samples", related: "Continue exploring teas", details: "Explore tea",
  },
};

const PRICE_UNITS_EN = { pcs: "pack", pack: "pack", "viên": "piece", "bánh": "cake", "hộp": "box", "chai": "bottle", "cái": "item" };

function ProductPhoto({ product, name, text, small = false }) {
  const [failed, setFailed] = useState(false);
  return <div className={`${styles.photo}${small ? ` ${styles.smallPhoto}` : ""}`}>
    {product.photoUrl && !failed
      ? <img src={product.photoUrl} alt={name} loading={small ? "lazy" : "eager"} fetchPriority={small ? "auto" : "high"} onError={() => setFailed(true)} style={{ objectPosition: product.photoPosition || "center" }}/>
      : <div className={styles.photoFallback}><span>Hoàng Long</span><strong>{name}</strong><small>{failed ? text.photoError : text.photoMissing}</small></div>}
  </div>;
}

export default function RetailProductDetail({ product, curatedSelection = null }) {
  const { locale } = useLocale();
  const t = COPY[locale === "en" ? "en" : "vi"];
  const { cart, addOption, openCart, buyNow: purchaseNow, catalogStatus, products } = useRetailCart();
  const liveProduct = products.find(item => item.id === product.id);
  const currentProduct = liveProduct || product;
  const facts = retailProductFacts(currentProduct, locale);
  const characteristics = retailTeaCharacteristics(currentProduct, locale);
  const publishedSensoryProfile = readSensoryProfile(currentProduct.flavors);
  const signatureNotes = publishedSensoryProfile
    ? presentSensoryNotes(publishedSensoryProfile,locale).slice(0,3).map(item=>item.label)
    : characteristics?.signatureNotes || facts.flavors;
  const options = retailOptions(currentProduct).sort((a, b) => {
    const aGrams = retailOptionGrams(a), bGrams = retailOptionGrams(b);
    return (aGrams ?? Infinity) - (bGrams ?? Infinity) || (a.price ?? Infinity) - (b.price ?? Infinity);
  });
  const [selectedKey, setSelectedKey] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [message, setMessage] = useState("");
  const [added, setAdded] = useState(false);
  const [sheetMode, setSheetMode] = useState(null);
  const sheetRef = useRef(null);
  const closeSheet = () => setSheetMode(null);
  useDialogFocus(sheetRef, Boolean(sheetMode), closeSheet);
  useEffect(() => {
    if (!sheetMode) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = previous; };
  }, [sheetMode]);
  const [brewMethod, setBrewMethod] = useState("tasting");
  const groupName = useId();
  const selected = options.find(option => option.key === selectedKey) || options.find(option => option.orderable) || options[0];
  const price = Number(selected?.price);
  const hasPrice = Number.isFinite(price) && price > 0;
  const stock = selected?.stock;
  const trackedStock = typeof stock === "number" && Number.isFinite(stock);
  const soldOut = trackedStock && stock <= 0;
  const inCart = selected ? Number(cart[selected.key] || 0) : 0;
  const remaining = trackedStock ? Math.max(0, Math.floor(stock) - inCart) : null;
  const maxQuantity = Math.max(0, Math.min(RETAIL_CART_MAX, trackedStock ? Math.floor(stock) : RETAIL_CART_MAX));
  const maxAddQuantity = Math.max(0, Math.min(RETAIL_CART_MAX - inCart, remaining ?? RETAIL_CART_MAX));
  const quantityNumber = Number(quantity);
  const validQuantity = Number.isInteger(quantityNumber) && quantityNumber >= 1 && quantityNumber <= maxQuantity;
  const canBuy = catalogStatus === "ready" && liveProduct && selected?.orderable && hasPrice && !soldOut && maxQuantity > 0 && validQuantity;
  const canAdd = canBuy && quantityNumber <= maxAddQuantity;
  const unit = sellingUnitLabel(selected?.unit, locale);
  const priceUnit = locale === "en" ? PRICE_UNITS_EN[selected?.unit] || unit : unit;
  const packName = option => option?.displayWeight || (option?.unit === "kg" ? "1 kg" : facts.packing || sellingUnitLabel(option?.unit, locale) || t.defaultPack);
  const selectedPackName = packName(selected);
  const subtotal = Number.isInteger(quantityNumber) && quantityNumber > 0 ? money.format(price * quantityNumber) : "—";
  const cartCount = Object.values(cart).reduce((total, value) => total + value, 0);
  const stockBadge = retailStockBadge(currentProduct, selected, locale);
  const catalogUnavailable = catalogStatus !== "ready" || !liveProduct || !selected;
  let availability = "", addLabel = t.add;
  if (catalogStatus === "loading") {
    availability = t.checking;
    addLabel = t.waiting;
  } else if (catalogUnavailable || (!selected.orderable && hasPrice && !soldOut)) {
    availability = catalogStatus === "error" ? t.loadError : t.unavailable;
    addLabel = t.unavailableAction;
  } else if (soldOut) {
    availability = addLabel = t.soldOut;
  } else if (maxQuantity === 0) {
    availability = remaining === 0 ? t.stockLimit : t.cartLimit;
    addLabel = t.cartFull;
  } else if (selected.orderable && !validQuantity) {
    availability = t.invalidQuantity;
  }
  const brewGuidance = retailBrewingGuidance(currentProduct, locale);
  const selectedBrew = brewGuidance.methods.find(method => method.id === brewMethod) || brewGuidance.methods[0];
  const shopHref = `/shop?lang=${locale}`;
  const related = products.filter(item => item.id !== product.id && item.kind !== "goods" && item.line !== "sample" && retailProductFacts(item, locale).groupId === facts.groupId).slice(0, 3);

  function selectOption(key) {
    setSelectedKey(key);
    setQuantity("1");
    setMessage("");
    setAdded(false);
  }

  function updateQuantity(next) {
    setQuantity(next);
    setMessage("");
    setAdded(false);
  }

  function addToCart(event, buyNow = false) {
    event.preventDefault();
    if (buyNow) {
      if (!canBuy) { setMessage(t.unavailable); return; }
      closeSheet();
      if (!purchaseNow(selected, quantityNumber)) setMessage(t.unavailable);
      return;
    }
    if (!canAdd) {
      setMessage(validQuantity ? t.unavailable : t.invalidQuantity);
      setAdded(false);
      return;
    }
    const accepted = addOption(selected, quantityNumber);
    if (accepted === true) { setQuantity("1"); closeSheet(); }
    setAdded(accepted === true);
    setMessage(accepted === true ? t.added(quantityNumber, unit) : t.unavailable);
  }

  return <article className={styles.detail} data-no-translate>
    <nav className={styles.breadcrumb} aria-label={locale === "en" ? "Breadcrumb" : "Đường dẫn"}>
      <Link href={shopHref}><ArrowLeft size={17} aria-hidden="true"/>{t.back}</Link><span aria-hidden="true">/</span><span>{facts.name}</span>
    </nav>

    <div className={styles.opening}>
      <ProductPhoto key={`${currentProduct.id}:${currentProduct.photoUrl || ""}`} product={currentProduct} name={facts.name} text={t}/>
      <div className={styles.productInfo}>
        <p className={styles.eyebrow}>{facts.groupLabel}</p>
        <h1>{facts.name}</h1>
        <CuratedTeaBadge entry={curatedSelection} locale={locale}/>
        {!!signatureNotes.length && <p className={styles.signature} aria-label={t.flavors}>{signatureNotes.slice(0, 3).join(" · ")}</p>}
        <div className={styles.price}>
          {hasPrice ? <strong>{money.format(price)} <small>/ {priceUnit}</small></strong>
            : <strong>{catalogStatus === "ready" && liveProduct ? t.requestPrice : "—"}</strong>}
          {stockBadge && <span className={styles.stockBadge} data-kind={stockBadge.kind}>{stockBadge.label}</span>}
        </div>

        <form className={styles.purchase} onSubmit={event => { event.preventDefault(); if (sheetMode && sheetMode !== "choose") addToCart(event, sheetMode === "buy"); }}>
          <button type="button" className={styles.variantRow} onClick={() => { setMessage(""); setSheetMode("choose"); }} disabled={!options.length}>
            <span>{locale === "en" ? "Select variation" : "Chọn phân loại"}</span><strong>{selectedPackName}{options.length > 1 ? (locale === "en" ? ` · ${options.length} options` : ` · ${options.length} phân loại`) : ""}</strong><ChevronRight size={17} aria-hidden="true"/>
          </button>
          {sheetMode && <div className={styles.sheetBackdrop} onClick={event => { if (event.target === event.currentTarget) closeSheet(); }}>
            <section className={styles.variantSheet} ref={sheetRef} role="dialog" aria-modal="true" aria-label={locale === "en" ? "Select variation" : "Chọn phân loại"} tabIndex={-1}>
              <div className={styles.sheetTop}>
                <ProductPhoto key={currentProduct.photoUrl || currentProduct.id} product={currentProduct} name={facts.name} text={t}/>
                <div><strong>{hasPrice ? money.format(price) : t.requestPrice}</strong><small>{trackedStock ? (locale === "en" ? `Stock: ${stock}` : `Kho: ${stock}`) : (locale === "en" ? "Stock confirmed when ordering" : "Xác nhận tồn kho khi đặt")}</small><span>{selectedPackName}</span></div>
                <button type="button" className={styles.sheetClose} aria-label={locale === "en" ? "Close" : "Đóng phân loại"} onClick={closeSheet}><X size={21}/></button>
              </div>
              <div className={styles.sheetBody}>
          {options.length > 1 ? <fieldset className={styles.packages}>
            <legend>{t.packing}</legend>
            <div className={styles.packGrid}>
            {options.map(option => {
              const unavailableStock = typeof option.stock === "number" && Number.isFinite(option.stock) && option.stock <= 0;
              const optionHasPrice = Number.isFinite(Number(option.price)) && Number(option.price) > 0;
              return <label key={option.key} className={`${styles.package}${selected?.key === option.key ? ` ${styles.selectedPackage}` : ""}`} data-unavailable={!option.orderable}>
                <input type="radio" name={groupName} value={option.key} checked={selected?.key === option.key} disabled={!option.orderable} onChange={() => selectOption(option.key)}/>
                <span><strong>{packName(option)}</strong><small>{unavailableStock ? t.soldOut : optionHasPrice ? money.format(option.price) : t.requestPrice}</small></span>
              </label>;
            })}
            </div>
          </fieldset> : selected && <p className={styles.singlePack}><span>{t.defaultPack}</span> <strong>{selectedPackName}</strong></p>}
          {!selected?.weight && selected?.unit === "kg" && facts.packing && <p className={styles.recordedPacking}>{t.recordedPacking}: {facts.packing}</p>}

          {hasPrice && !soldOut && selected?.orderable && <div className={styles.quantityRow}>
            <label htmlFor={`${groupName}-quantity`}>{t.quantity}</label>
            <div className={styles.stepper}>
              <button type="button" aria-label={t.less} disabled={!validQuantity || quantityNumber <= 1} onClick={() => updateQuantity(String(quantityNumber - 1))}><Minus size={17} aria-hidden="true"/></button>
              <input id={`${groupName}-quantity`} type="number" inputMode="numeric" min="1" max={maxQuantity || 1} step="1" required disabled={maxQuantity === 0} value={quantity} onChange={event => updateQuantity(event.target.value)} onBlur={() => { if (quantity === "") updateQuantity("1"); }} aria-describedby={`${groupName}-availability`}/>
              <button type="button" aria-label={t.more} disabled={maxQuantity === 0 || quantityNumber >= maxQuantity} onClick={() => updateQuantity(String(validQuantity ? quantityNumber + 1 : 1))}><Plus size={17} aria-hidden="true"/></button>
            </div>
          </div>}

          <p id={`${groupName}-availability`} className={styles.availability} role="status">
            {availability}
          </p>
          {stockBadge?.detail && <p className={styles.stockDetail}>{stockBadge.detail}</p>}

          {!hasPrice && catalogStatus === "ready" && liveProduct && selected && !soldOut && <p className={styles.contactNote}>{t.noPrice}</p>}
              </div>
              <div className={styles.sheetFooter}>
                {sheetMode === "choose" ? <button type="button" className={styles.primary} onClick={closeSheet}>{locale === "en" ? "Confirm" : "Xác nhận"}</button> : <button type="button" className={styles.primary} disabled={sheetMode === "buy" ? !canBuy : !canAdd} onClick={event => addToCart(event,sheetMode === "buy")}>{sheetMode === "buy" ? (locale === "en" ? "Buy now" : "Mua ngay") : t.add}</button>}
              </div>
            </section>
          </div>}
          <div className={styles.buyBar}>
            <div className={styles.buySummary}>
              <small>{added ? t.addedToCart : (selected ? (quantityNumber > 1 ? `${quantityNumber} × ${selectedPackName}` : selectedPackName) : t.packing)}</small>
              {hasPrice && <strong>{subtotal}</strong>}
            </div>
            <div className={styles.buyActions}>
              <a className={styles.chatDock} href={EVENT_CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer"><MessageCircle size={20} aria-hidden="true"/><span>{locale === "en" ? "Chat" : "Chat"}</span></a>
              {hasPrice || soldOut || catalogUnavailable
                ? <><button className={`${styles.primary} ${styles.secondaryPurchase}`} type="button" disabled={!selected?.orderable || catalogStatus !== "ready"} onClick={() => { setMessage(""); setSheetMode("add"); }}>{addLabel}</button>
                  <button className={styles.primary} type="button" disabled={!selected?.orderable || catalogStatus !== "ready"} onClick={() => { setMessage(""); setSheetMode("buy"); }}>{locale === "en" ? "Buy now" : "Mua ngay"}</button></>
                : <a className={styles.primary} href={EVENT_CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer">{t.requestPrice}</a>}
              {cartCount > 0 && <button type="button" className={styles.dockCart} onClick={openCart} aria-label={t.openCart(cartCount)}><ShoppingBag size={18} aria-hidden="true"/><b aria-hidden="true">{cartCount}</b></button>}
            </div>
          </div>
          {cartCount > 0 && <p className={styles.purchaseNote}>{locale === "en" ? "Buy now orders only this selected pack and quantity; the cart stays unchanged." : "Mua ngay chỉ đặt quy cách và số lượng đã chọn; giỏ hàng được giữ nguyên."}</p>}
          {message && <div className={`${styles.feedback}${added ? "" : ` ${styles.feedbackError}`}`} role={added ? "status" : "alert"}>
            {added && <Check size={17} aria-hidden="true"/>}<p>{message}</p>{added && <button type="button" onClick={openCart}>{t.viewCart}<ArrowRight size={16} aria-hidden="true"/></button>}
          </div>}
        </form>

        <section className={styles.trust} aria-label={t.reassurance}>
          <details><summary><ReceiptText size={18} aria-hidden="true"/><span>{t.trustPrice}</span><ChevronDown size={16} aria-hidden="true"/></summary><div><p>{t.trustPriceNote}</p><Link href="/shipping">{t.shipping}<ArrowRight size={15} aria-hidden="true"/></Link></div></details>
          <details><summary><PackageCheck size={18} aria-hidden="true"/><span>{t.trustReturns}</span><ChevronDown size={16} aria-hidden="true"/></summary><div><p>{t.trustReturnsNote}</p><Link href="/returns">{t.returns}<ArrowRight size={15} aria-hidden="true"/></Link></div></details>
          <details><summary><MessageCircle size={18} aria-hidden="true"/><span>{t.trustContact}</span><ChevronDown size={16} aria-hidden="true"/></summary><div><p>{t.trustContactNote}</p><div className={styles.trustContacts}><a href={`tel:${EVENT_CONTACT.phone}`}>{EVENT_CONTACT.phoneLabel}</a><a href={EVENT_CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer">{t.contactZalo}<ArrowRight size={15} aria-hidden="true"/></a></div></div></details>
          {currentProduct.kind !== "goods" && currentProduct.line !== "sample" && <details className={styles.volumeBenefits}>
            <summary><ShoppingBag size={18} aria-hidden="true"/><span>{t.freeShipping(RETAIL_VOLUME_POLICY.freeShippingGrams / 1000)}</span><ChevronDown size={16} aria-hidden="true"/></summary>
            <div><p>{t.volumeTitle}</p><ul>{RETAIL_VOLUME_POLICY.tiers.map(tier => <li key={tier.grams}>{t.volumeTier(tier.grams / 1000, tier.percent)}</li>)}</ul><small>{t.volumeNote}</small></div>
          </details>}
        </section>
        {(facts.note || characteristics) && <section className={styles.about} aria-labelledby={`${groupName}-about`}>
          <h2 id={`${groupName}-about`}>{t.aboutTea}</h2>
          {facts.note && <p className={styles.note}>{facts.note}</p>}
          {characteristics && <div className={styles.characteristics}>
            <dl>
              <div><dt>{characteristics.labels.feeling}</dt><dd>{characteristics.feeling}</dd></div>
              <div><dt>{characteristics.labels.moment}</dt><dd>{characteristics.moment}</dd></div>
              <div><dt>{characteristics.labels.serving}</dt><dd>{characteristics.serving}</dd></div>
            </dl>
            <p>{characteristics.labels.caffeine}</p>
          </div>}
        </section>}
      </div>
    </div>

    {currentProduct.kind !== "goods" && currentProduct.line !== "sample" && <ProductSensoryProfile flavors={currentProduct.flavors} locale={locale} productName={facts.name}/>}

    <div className={styles.detailsGrid}>
      {selectedBrew && <section className={styles.brewing} aria-labelledby={`${groupName}-brew`}>
        <p className={styles.eyebrow}>Hoàng Long</p><h2 id={`${groupName}-brew`}>{t.brewing}</h2>
        {selectedBrew && <>
          <div className={styles.brewMethods} role="group" aria-label={t.brewMethods}>{brewGuidance.methods.map(method => <button type="button" key={method.id} aria-pressed={selectedBrew.id === method.id} onClick={() => setBrewMethod(method.id)}>{method.label}</button>)}</div>
          <div className={styles.brewMethod} role="region" aria-live="polite" aria-label={selectedBrew.label}><strong>{selectedBrew.duration}</strong><span>{selectedBrew.caption}</span><p>{selectedBrew.instructions}</p></div>
          <p className={styles.brewNote}>{brewGuidance.note}</p>
        </>}
      </section>}
      <section className={styles.business} aria-labelledby={`${groupName}-business`}><h2 id={`${groupName}-business`}>{t.businessTitle}</h2><p>{t.businessNote}</p><div><Link href={tradeEnquiryHref(currentProduct.id, "quote", "", locale)}>{t.quote}<ArrowRight size={16} aria-hidden="true"/></Link><Link href={tradeEnquiryHref(currentProduct.id, "sample", "", locale)}>{t.sample}</Link></div></section>
    </div>

    <RetailTeaComparison products={products} locale={locale} currentProductId={currentProduct.id}/>

    <RetailTeaBundles locale={locale} productId={currentProduct.id} compact/>

    <nav className={styles.policies} aria-label={t.policies}><strong>{t.policies}</strong><div><Link href="/shipping">{t.shipping}</Link><Link href="/returns">{t.returns}</Link><Link href="/terms">{t.terms}</Link></div></nav>

    {!!related.length && <section className={styles.related} aria-labelledby={`${groupName}-related`}>
      <div className={styles.relatedHeading}><h2 id={`${groupName}-related`}>{t.related}</h2><Link href={shopHref}>{t.back}<ArrowRight size={16} aria-hidden="true"/></Link></div>
      <div className={styles.relatedGrid}>{related.map(item => {
        const itemFacts = retailProductFacts(item, locale);
        return <Link href={retailProductHref(item.id, locale)} className={styles.relatedProduct} key={item.id}>
          <ProductPhoto key={item.photoUrl || item.id} product={item} name={itemFacts.name} text={t} small/>
          <span>{itemFacts.groupLabel}</span><h3>{itemFacts.name}</h3><div>{t.details}<ArrowRight size={16} aria-hidden="true"/></div>
        </Link>;
      })}</div>
    </section>}
  </article>;
}
