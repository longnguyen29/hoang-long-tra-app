"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, ShoppingBag, Phone, MessageCircle } from "lucide-react";
import { EVENT_CONTACT } from "@/lib/event-contact";
import PolicyLinks from "@/components/PolicyLinks";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { isGiftProduct } from "@/lib/gift-boxes";
import { retailOptions } from "@/lib/retail-catalog";
import { retailVolumeBenefits } from "@/lib/retail-volume-policy";
import { useRetailCart } from "./RetailCartProvider";
import RetailCatalogGrid, { RetailCatalogSkeleton } from "./RetailCatalogGrid";
import RetailCheckoutDrawer from "./RetailCheckoutDrawer";
import RetailProductDetail from "./RetailProductDetail";
import RetailVolumeOffer from "./RetailVolumeOffer";
import RetailCampaignIntro, { RetailCampaignFAQ } from "./RetailCampaignIntro";
import RetailCampaignLanding from "./RetailCampaignLanding";
import { trackRetailOrderReceived } from "@/lib/meta-pixel";
import RetailPartnerBanner from "./RetailPartnerBanner";
import RetailTeaBundles from "./RetailTeaBundles";
import CuratedTeaSelection from "./CuratedTeaSelection";
import useCuratedTeas from "./useCuratedTeas";
import PublicSiteHeader from "./PublicSiteHeader";
import styles from "./TeaShop.module.css";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

function ShopFooter({ vi }) {
  return <footer className={styles.shopFooter}>
    <PolicyLinks className={styles.policyLinks} />
    <Link href="/privacy">{vi ? "Quyền riêng tư" : "Privacy"}</Link>
    <div id="shop-cookie-preferences" />
  </footer>;
}

function OrderReceived({ order, isGoods, locale, onContinue, campaign }) {
  const vi = locale === "vi";
  const heading = useRef(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);
  async function copyOrder() {
    try { await navigator.clipboard.writeText(order.id); setCopied(true); }
    catch { setCopied(false); }
  }
  return <main className={styles.page} data-no-translate>
    <PublicSiteHeader />
    <section className={styles.complete}>
      <span className={styles.completeMark}><Check size={24} aria-hidden="true" /></span>
      <h1 ref={heading} tabIndex={-1}>{vi ? "Hoàng Long đã nhận đơn" : "Hoàng Long received your order"}</h1>
      <p>{vi ? "Chúng tôi sẽ liên hệ để xác nhận đơn, phí giao và cách thanh toán." : "We’ll contact you to confirm your order, delivery costs and how to pay."}</p>
      <dl className={styles.receiptDetails}>
        <div><dt>{vi ? "Mã đơn" : "Order number"}</dt><dd><code>{order.id}</code><button type="button" onClick={copyOrder} aria-label={vi ? "Sao chép mã đơn" : "Copy order number"}><Copy size={16} aria-hidden="true" /></button></dd></div>
        <div><dt>{vi ? "Tạm tính" : "Estimated total"}</dt><dd><b>{money.format(order.total)}</b></dd></div>
      </dl>
      <section className={styles.receiptNext}><h2>{vi?"Tiếp theo là gì?":"What happens next?"}</h2><ol><li>{vi?"Hoàng Long kiểm tra đơn và liên hệ xác nhận hàng, phí giao.":"We review availability and confirm delivery costs with you."}</li><li>{vi?"Bạn xác nhận tổng tiền và phương thức thanh toán.":"You confirm the total and payment method."}</li><li>{vi?"Sau khi thống nhất, đơn hàng được chuẩn bị và bàn giao vận chuyển.":"After confirmation, we prepare and dispatch the order."}</li></ol><div><a href={"tel:"+EVENT_CONTACT.phone}><Phone size={16}/>{EVENT_CONTACT.phoneLabel}</a><a href={EVENT_CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer"><MessageCircle size={16}/>{vi?"Trao đổi qua Zalo":"Chat on Zalo"}</a></div></section>
      {copied && <small role="status">{vi ? "Đã sao chép mã đơn" : "Order number copied"}</small>}
      <Link className={styles.continue} href={campaign ? "/shop/uu-dai" : isGoods ? "/goods" : "/shop"} onClick={event => {
        // The listing can be the same route as the receipt.
        if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && window.location.pathname === (campaign ? "/shop/uu-dai" : isGoods ? "/goods" : "/shop")) {
          event.preventDefault();
          onContinue();
        }
      }}>{vi ? "Tiếp tục mua sắm" : "Continue shopping"} <ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
    <ShopFooter vi={vi} />
  </main>;
}

export default function TeaShop({ mode = "tea", product = null, campaign = false, children }) {
  const { locale } = useLocale();
  const vi = locale === "vi";
  const isGoods = mode === "goods";
  const isGifts = mode === "gifts";
  const curated = useCuratedTeas(!isGoods && !isGifts);
  const { products: allProducts, vendors, cart, setCartOpen, catalogStatus, changeQuantity, buyNow } = useRetailCart();
  const [complete, setComplete] = useState(null);
  const products = allProducts.filter(item => isGoods ? item.kind === "goods" && !isGiftProduct(item) : item.kind !== "goods" && item.line !== "sample");
  const lines = allProducts.flatMap(retailOptions).filter(option => cart[option.key] > 0).map(option => ({ ...option, qty: cart[option.key] }));
  const count = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  const benefits = retailVolumeBenefits(lines);
  const cartLabel = vi ? `Mở giỏ hàng có ${count} sản phẩm` : `Open cart with ${count} items`;

  function receiveOrder(order, purchasedCart, direct) {
    trackRetailOrderReceived(order.id);
    if (!direct) for (const [key, quantity] of Object.entries(purchasedCart)) changeQuantity(key, -quantity);
    setCartOpen(false);
    setComplete(order);
    fetch("/api/notify-order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: order.id }) }).catch(() => {});
  }

  if (complete) return <OrderReceived order={complete} isGoods={isGoods} campaign={campaign} locale={locale} onContinue={() => setComplete(null)} />;

  if (campaign) return <main className={styles.page} data-no-translate>
    <RetailPartnerBanner locale={locale}/>
    <RetailCampaignLanding products={products} locale={locale} catalogStatus={catalogStatus} onOrder={receiveOrder}/>
    <ShopFooter vi={vi}/>
    <RetailCheckoutDrawer locale={locale} lines={lines} benefits={benefits} onOrder={receiveOrder}/>
  </main>;

  return <main className={styles.page} data-no-translate>
    <PublicSiteHeader>
      <button type="button" onClick={() => setCartOpen(true)} className={styles.cartButton} aria-label={cartLabel}>
        <ShoppingBag size={19} aria-hidden="true" /><span>{vi ? "Giỏ hàng" : "Cart"}</span><b>{count}</b>
      </button>
    </PublicSiteHeader>

    <RetailPartnerBanner locale={locale} />
    {isGifts ? children : product ? <RetailProductDetail key={product.id} product={product} curatedSelection={curated.entries.find(entry => entry.productId === product.id)} /> : <>
      <section className={styles.intro}>
        <div>
          <h1>{campaign ? (vi ? "Chọn trà, mua trực tiếp từ Hoàng Long" : "Choose tea, buy directly from Hoàng Long") : isGoods ? (vi ? "Sản vật Tây Bắc" : "Northwest pantry") : (vi ? "Chọn trà hợp gu" : "Find your kind of tea")}</h1>
          <p>{campaign ? (vi ? "Chọn theo gu, xem giá từng quy cách và đặt hàng ngay. Ưu đãi đủ điều kiện được tự động tính trong giỏ." : "Choose by taste, see pack prices and order directly. Eligible benefits are calculated in your cart.") : isGoods ? (vi ? "Sản vật từ những người làm nghề ở Tây Bắc." : "Food from independent producers in Vietnam’s Northwest.")
            : (vi ? "Trà thanh, hương hoa hay vị đậm. Chọn theo gu và xem giá từng gói." : "Light, floral or full-bodied. Browse by taste and see the price per pack.")}</p>
        </div>
        {!isGoods && <nav className={styles.shopChoices} aria-label={vi ? "Khám phá cửa hàng" : "Explore the shop"}>
          {campaign && <a href="#tea-selection">{vi ? "Chọn trà ngay" : "Shop tea"} <ArrowRight size={14} aria-hidden="true" /></a>}
          {catalogStatus === "error" && <Link href={`/shop/hop-qua?lang=${locale}`}>{vi ? "Hộp quà trà" : "Tea gift boxes"} <ArrowRight size={14} aria-hidden="true" /></Link>}
          <a href="#tea-bundles">{vi ? "Bộ trà theo dịp" : "Tea sets"} <ArrowRight size={14} aria-hidden="true" /></a>
          <a href="#partner-teas">{vi ? "Trà tuyển chọn" : "Selected partner teas"} <ArrowRight size={14} aria-hidden="true" /></a>
        </nav>}
      </section>
      {campaign && <RetailCampaignIntro products={products} locale={locale} />}
      {campaign && <div className={styles.shopExtras}><RetailVolumeOffer locale={locale} benefits={count > 0 ? benefits : undefined} /></div>}
      <div id={isGoods ? undefined : "tea-selection"}>
        {catalogStatus === "loading" ? <RetailCatalogSkeleton label={vi ? "Đang tải danh mục…" : "Loading catalogue…"} />
          : catalogStatus === "error" ? <div className={styles.loadError} role="alert">
            <p>{vi ? "Chưa tải được danh mục." : "We couldn’t load the catalogue."}</p>
            <button type="button" onClick={() => window.location.reload()}>{vi ? "Tải lại danh mục" : "Reload catalogue"}</button>
          </div>
          : <RetailCatalogGrid products={products} vendors={vendors} locale={locale} cart={cart} quantity={changeQuantity} mode={mode} campaign={campaign} buyNow={option => buyNow(option, 1)} />}
      </div>
      {catalogStatus === "ready" && !isGoods && <>
        <RetailTeaBundles locale={locale} />
        <CuratedTeaSelection products={products} state={curated} locale={locale} />
        {campaign && <RetailCampaignFAQ locale={locale} />}
        <div className={styles.shopExtras}>
          {!campaign && <RetailVolumeOffer locale={locale} />}
          <Link href="/catalog">{vi ? "Mua trà cho quán và doanh nghiệp" : "Wholesale tea for cafés and businesses"} <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      </>}
    </>}
    {!isGifts && count > 0 && <button className={styles.cartRail} data-product={Boolean(product)} type="button" onClick={() => setCartOpen(true)}>
      <ShoppingBag size={19} aria-hidden="true" />
      <span>{vi ? `${count} sản phẩm` : `${count} ${count === 1 ? "item" : "items"}`}<b>{catalogStatus === "ready" ? money.format(benefits.total) : "…"}</b></span>
      <strong>{vi ? "Xem giỏ hàng" : "View cart"} <ArrowRight size={17} aria-hidden="true" /></strong>
    </button>}
    <ShopFooter vi={vi} />
    <RetailCheckoutDrawer locale={locale} lines={lines} benefits={benefits} onOrder={receiveOrder} />
  </main>;
}
