"use client";

import SaleTermsFields from "./SaleTermsFields";
import { saleAmounts, RECIPIENTS } from "@/lib/sale-terms";
import { useEffect, useMemo, useState, useRef } from "react";
import { ArrowLeft, Check, Minus, Plus, ShoppingBag, Store, X } from "lucide-react";
import { fromCatalogRow, fromOrderRow, fromVariantRow, toOrderRow } from "@/lib/mappers";
import styles from "./NewOrderPanel.module.css";
import {createOrderSubmission} from "@/lib/order-submission";
import {useDialogFocus} from "./useDialogFocus";
import FormattedNumberInput from "@/components/FormattedNumberInput";
import { reorderLinesFromOrder } from "@/lib/reorder-draft";
import { catalogSellingUnit, formatLineQuantities, orderLineSellingUnit, ORDER_UNIT_CHOICES, sellingUnitLabel, validSaleQuantity } from "@/lib/selling-units";

const blankLine = () => ({ id: crypto.randomUUID(), productKey: "", qty: 1, unitPrice: "" });

const formatMoney = (value) => new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
}).format(value || 0);

function flattenProducts(products) {
  return products.flatMap((product) => {
    if (product.variants?.length) {
      return product.variants.map((variant) => ({
        key: `${product.id}__${variant.weight}`,
        productId: product.id,
        weight: variant.weight,
        line: product.line,
        kind: product.kind,
        packSize: product.packSize,
        name: product.name,
        price: variant.price ?? null,
        available: product.available,
      }));
    }
    return [{
      key: product.id,
      productId: product.id,
      weight: null,
      line: product.line,
      kind: product.kind,
      packSize: product.packSize,
      name: product.name,
      price: product.price ?? null,
      available: product.available,
    }];
  });
}

export default function NewOrderPanel({ supabase, onClose, onCreated, sourceOrder = null, initialDraft = null, b2bCustomer = null }) {
  const submissionRef=useRef(null);
  const submissionBusyRef=useRef(false);
  const reorderLinkFailedRef=useRef(false);
  if(!submissionRef.current)submissionRef.current=createOrderSubmission();
  const [submissionState,setSubmissionState]=useState("idle");
  const [step, setStep] = useState("edit");
  const [type, setType] = useState(b2bCustomer ? "wholesale" : sourceOrder?.type || (initialDraft ? "" : "retail"));
  const [customerName, setCustomerName] = useState(b2bCustomer?.business_name || sourceOrder?.customerName || initialDraft?.customerName || "");
  const [contact, setContact] = useState(b2bCustomer?.preferred_contact || b2bCustomer?.contact || sourceOrder?.contact || initialDraft?.contact || "");
  const [address, setAddress] = useState(b2bCustomer?.delivery_address || sourceOrder?.address || initialDraft?.address || "");
  const [taxNumber, setTaxNumber] = useState(b2bCustomer?.b2b_legal?.taxId || sourceOrder?.taxNumber || "");
  const [rate,setRate]=useState(sourceOrder?.saleVatRate ?? 0);
  const [recipient,setRecipient]=useState(sourceOrder?.paymentRecipient ?? "hoang-long");
  const [note, setNote] = useState(initialDraft?.note || "");
  const [paymentMethod, setPaymentMethod] = useState(sourceOrder?.paymentMethod || (initialDraft ? "" : "qr"));
  const [lines, setLines] = useState(() => {
    const copied = reorderLinesFromOrder(sourceOrder, () => crypto.randomUUID());
    return copied.length ? copied : [blankLine()];
  });
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [catalogAttempt,setCatalogAttempt]=useState(0);
  const [catalogFailed,setCatalogFailed]=useState(false);
  const dialogRef=useRef(null);
  useDialogFocus(dialogRef,true,()=>{if(!saving)onClose()});

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      setLoadingProducts(true);setCatalogFailed(false);
      try {
      const [productResult, variantResult] = await Promise.all([
        supabase.from("catalog_products").select("*").order("line"),
        supabase.from("catalog_variants").select("*"),
      ]);
      if (!active) return;
      if (productResult.error || variantResult.error) {
        setCatalogFailed(true);
        setLoadingProducts(false);
        return;
      }
      const variantsByProduct = {};
      for (const row of variantResult.data || []) {
        (variantsByProduct[row.product_id] ||= []).push(fromVariantRow(row));
      }
      setProducts((productResult.data || []).map((row) => {
        const product = fromCatalogRow(row);
        product.variants = variantsByProduct[product.id] || [];
        return product;
      }));
      setLoadingProducts(false);
      }catch{if(active){setCatalogFailed(true);setLoadingProducts(false)}}
    }
    loadProducts();
    return () => { active = false; };
  }, [supabase,catalogAttempt]);

  const orderableProducts = useMemo(
    () => flattenProducts(products).filter((product) => product.available !== false),
    [products]
  );
  const unavailableLines = loadingProducts || catalogFailed ? [] : lines.filter((line) => (
    line.sourceName && !orderableProducts.some((product) => product.key === line.productKey)
  ));
  const selectedLines = useMemo(() => lines.map((line) => {
    const product = orderableProducts.find((item) => item.key === line.productKey);
    if (!product) return null;
    const enteredPrice = line.unitPrice === "" ? null : Number(line.unitPrice);
    const price = type === "wholesale" ? enteredPrice : product.price;
    return {
      ...line,
      product,
      qty: Number(line.qty),
      price: Number.isFinite(price) && price >= 0 ? price : null,
      unit: orderLineSellingUnit(line, product, type),
    };
  }).filter(Boolean), [lines, orderableProducts, type]);

  const allLinesPriced = selectedLines.length > 0 && selectedLines.every((line) => line.price !== null);
  const estimatedTotal = allLinesPriced
    ? selectedLines.reduce((total, line) => total + line.price * line.qty, 0)
    : null;
  const canReview = Boolean(
    ["retail", "wholesale"].includes(type)
    && ["qr", "cash"].includes(paymentMethod)
    && customerName.trim()
    && contact.trim()
    && selectedLines.length === lines.length
    && lines.length > 0
    && selectedLines.every((line) => validSaleQuantity(line.qty, line.unit, type))
    && (type !== "retail" || selectedLines.every((line) => line.price !== null))
    && !loadingProducts
    && !catalogFailed
    && !saving
  );
  const unitSummary = useMemo(() => formatLineQuantities(selectedLines) || "Chưa chọn sản phẩm", [selectedLines]);

  const setLine = (id, patch) => setLines((current) => current.map((line) => (
    line.id === id ? { ...line, ...patch } : line
  )));
  const removeLine = (id) => setLines((current) => (
    current.length === 1 ? current : current.filter((line) => line.id !== id)
  ));
  const selectProduct = (lineId, productKey) => {
    const product = orderableProducts.find((item) => item.key === productKey);
    setLine(lineId, {
      productKey,
      sourceUnit: "",
      unitPrice: type === "wholesale" && product?.price !== null ? product.price : "",
    });
  };
  const changeType = (nextType) => {
    setType(nextType);
    setStep("edit");
    if (nextType === "wholesale") {
      setLines((current) => current.map((line) => {
        const product = orderableProducts.find((item) => item.key === line.productKey);
        return { ...line, unitPrice: product?.price ?? "" };
      }));
    }
  };

  const createOrder = async () => {
    if (!canReview || step !== "review" || submissionState==="uncertain" || submissionBusyRef.current) return;
    submissionBusyRef.current=true;
    setSaving(true);
    setError("");
    const now = new Date().toISOString();
    const serializedLines = selectedLines.map(({ product, qty, price, unit }) => ({
      name: product.weight
        ? {
          en: `${product.name.en || product.name.vi} (${product.weight})`,
          vi: `${product.name.vi || product.name.en} (${product.weight})`,
        }
        : product.name,
      qty,
      unit,
      price,
      productId: product.productId,
      weight: product.weight,
    }));
    const draft = {
      id: `order-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 4)}`,
      ts: now,
      type,
      customerName: customerName.trim(),
      contact: contact.trim(),
      address: address.trim(),
      taxNumber: taxNumber.trim(),
      vat: type === "retail" ? 10 : null,
      promo: null,
      note: note.trim(),
      lines: serializedLines,
      totalKg: type === "wholesale" ? selectedLines.reduce((total, line) => total + (line.unit === "kg" ? line.qty : 0), 0) : null,
      totalItems: type === "retail" ? selectedLines.reduce((total, line) => total + line.qty, 0) : null,
      estimatedTotal, saleVatRate:rate, paymentRecipient:recipient,
      tier: null,
      paymentMethod,
      reorderOfOrderId: sourceOrder?.id || null,
      status: "pending",
      stage: "new_order",
      health: "on_track",
      waitingOn: null,
      healthNote: "",
      healthChangedAt: now,
      trackingCode: "",
      parcelPhoto: "",
      unread: true,
    };

    try {
      const result=await submissionRef.current.run({
        create:async()=>{
          if(type === "retail"){
            const response=await supabase.rpc("staff_submit_retail_order_with_terms",{
              p_vat_rate:rate,p_recipient:recipient,
              p_customer_name:draft.customerName,p_contact:draft.contact,p_address:draft.address,
              p_tax_number:draft.taxNumber,p_note:draft.note,p_lines:draft.lines,
              p_total_items:draft.totalItems,p_estimated_total:draft.estimatedTotal,
              p_promo:null,p_payment_method:draft.paymentMethod,
            });
            if(!response.error && response.data?.[0]?.id && sourceOrder?.id){
              try{
                const linked=await supabase.from("orders").update({reorder_of_order_id:sourceOrder.id}).eq("id",response.data[0].id).select("id,reorder_of_order_id").maybeSingle();
                if(linked.error||linked.data?.reorder_of_order_id!==sourceOrder.id)reorderLinkFailedRef.current=true;
              }catch{reorderLinkFailedRef.current=true}
            }
            return {id:response.data?.[0]?.id,error:response.error,status:response.status};
          }
          const response=await supabase.from("orders").insert(toOrderRow(draft));
          return {id:draft.id,error:response.error,status:response.status};
        },
        read:id=>supabase.from("orders").select("*").eq("id",id).single(),
      });
      if(result.state==="busy"||result.state==="complete")return;
      setSubmissionState(result.state);
      if(result.state==="created"){onCreated(fromOrderRow(result.data),{reorderLinkFailed:reorderLinkFailedRef.current});return}
      if(result.state==="read_failed")setError(`Đơn ${result.id} đã được tạo. Chưa tải lại được; bấm “Tải đơn vừa tạo” để thử lại, không tạo đơn mới.`);
      else if(result.state==="uncertain")setError("Chưa xác nhận được kết quả tạo đơn. Đóng phiếu và tải lại Order Book để kiểm tra trước khi tạo tiếp.");
      else setError(result.error?.message?.includes("out_of_stock")
        ? "Sản phẩm vừa hết hàng hoặc không còn đủ số lượng. Hãy quay lại điều chỉnh đơn."
        : "Chưa tạo được đơn. Kiểm tra thông tin và thử lại.");
    } finally { submissionBusyRef.current=false;setSaving(false); }

  };

  const submit = (event) => {
    event.preventDefault();
    if (!canReview) return;
    if (step === "edit") {
      setError("");
      setStep("review");
      return;
    }
    createOrder();
  };

  return <div className={styles.backdrop} onMouseDown={(event) => {
    if (event.target === event.currentTarget && !saving) onClose();
  }}>
    <aside ref={dialogRef} tabIndex={-1} className={styles.panel} aria-label={sourceOrder ? "Đặt lại đơn hàng" : "Tạo đơn hàng mới"} aria-modal="true" role="dialog">
      <header className={styles.header}>
        <div><p>{step === "edit" ? sourceOrder ? `Đặt lại từ ${sourceOrder.id}` : "Order intake" : "Final check"}</p><h2>{step === "edit" ? sourceOrder ? "Đặt lại đơn" : "Tạo đơn mới" : "Kiểm tra trước khi tạo"}</h2></div>
        <button type="button" onClick={onClose} disabled={saving} aria-label="Đóng"><X /></button>
      </header>
      {catalogFailed&&<p role="alert" className={styles.error}>Chưa tải được danh mục sản phẩm. <button type="button" onClick={()=>setCatalogAttempt(value=>value+1)}>Thử tải danh mục lại</button></p>}
      <form onSubmit={submit}>
        {step === "edit" ? <>
          {sourceOrder && <p className={styles.reorderHint}>Đã lấy thông tin từ đơn {sourceOrder.id}. Kiểm tra lại địa chỉ, sản phẩm, số lượng và giá trước khi tạo đơn mới. Đơn cũ vẫn giữ nguyên.</p>}
          {initialDraft && <p className={styles.reorderHint}>Thông tin từ trợ lý là bản nháp. Kiểm tra thông tin khách, chọn loại đơn, sản phẩm, giá và cách thanh toán trước khi tạo.</p>}
          {b2bCustomer && <p className={styles.reorderHint}>Đơn sỉ cho {b2bCustomer.business_name}. Thông tin được lấy từ hồ sơ khách hàng.</p>}
          {!b2bCustomer && <section className={styles.typeSwitch} aria-label="Loại đơn hàng">
            <button type="button" data-active={type === "retail"} onClick={() => changeType("retail")}>
              <ShoppingBag /><span><b>Đơn lẻ</b><small>Trừ tồn kho khi xác nhận tạo</small></span>{type === "retail" && <Check />}
            </button>
            <button type="button" data-active={type === "wholesale"} onClick={() => changeType("wholesale")}>
              <Store /><span><b>Đơn sỉ</b><small>Nhập giá riêng cho khách nếu cần</small></span>{type === "wholesale" && <Check />}
            </button>
          </section>}
          <section className={styles.section}>
            <div className={styles.sectionTitle}><span>01</span><h3>Khách hàng</h3></div>
            <div className={styles.fieldGrid}>
              <label>Họ tên / doanh nghiệp<input autoFocus required value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Nguyễn Văn A" /></label>
              <label>Điện thoại / liên hệ<input required value={contact} onChange={(event) => setContact(event.target.value)} placeholder="090…" /></label>
              <label className={styles.wide}>Địa chỉ giao hàng<input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Số nhà, đường, tỉnh thành" /></label>
              <label>Mã số thuế<input value={taxNumber} onChange={(event) => setTaxNumber(event.target.value)} placeholder="Không bắt buộc" /></label>
              <label>Thanh toán<select required value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>{initialDraft && <option value="">Chọn hình thức thanh toán</option>}<option value="qr">Chuyển khoản QR</option><option value="cash">Tiền mặt</option></select></label>
            </div>
          </section>
          <section className={styles.section}>
            <div className={styles.sectionTitle}><span>02</span><h3>Sản phẩm</h3></div>
            {type === "retail" && sourceOrder && <p className={styles.catalogHint}>Đơn lẻ dùng giá danh mục hiện tại và trừ tồn kho khi tạo. Chọn Đơn sỉ nếu cần nhập giá riêng.</p>}
            {unavailableLines.length > 0 && <p className={styles.error} role="alert">{unavailableLines.length} sản phẩm từ đơn cũ không còn trong danh mục đang bán. Chọn sản phẩm thay thế hoặc xóa dòng trước khi tiếp tục.</p>}
            <div className={styles.lineList}>
              {lines.map((line, index) => {
                const product = orderableProducts.find((item) => item.key === line.productKey);
                const unit = orderLineSellingUnit(line, product, type);
                const fractional = type === "wholesale" && ["kg", "g", "t", "ton", "tons"].includes(unit);
                const unitChoices = ORDER_UNIT_CHOICES.includes(unit) ? ORDER_UNIT_CHOICES : [...ORDER_UNIT_CHOICES, unit];
                return <div className={styles.line} data-wholesale={type === "wholesale"} key={line.id}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <label>Sản phẩm<select required disabled={loadingProducts} value={line.productKey} onChange={(event) => selectProduct(line.id, event.target.value)}>
                  <option value="">{loadingProducts ? "Đang tải danh mục…" : line.sourceName ? `Chọn lại: ${line.sourceName}` : "Chọn trà / quy cách"}</option>
                  {line.productKey && !orderableProducts.some((product) => product.key === line.productKey) && <option value={line.productKey} disabled>Không còn bán: {line.sourceName}</option>}
                  {orderableProducts.map((product) => <option key={product.key} value={product.key}>{product.name.vi || product.name.en}{product.weight || product.packSize ? ` · ${product.weight || product.packSize}` : ""}{product.price !== null ? ` · ${formatMoney(product.price)} / ${sellingUnitLabel(catalogSellingUnit(product))}` : " · chưa có giá"}</option>)}
                </select></label>
                <label>Số lượng{product ? ` (${sellingUnitLabel(unit)})` : ""}<FormattedNumberInput required min={fractional ? "0.001" : "1"} step={fractional ? "0.001" : "1"} value={line.qty} onChange={(event) => setLine(line.id, { qty: event.target.value })} /></label>
                {type === "wholesale" && <label className={styles.unitField}>Đơn vị<select disabled={!product} value={unit} onChange={(event) => setLine(line.id, { sourceUnit: event.target.value })}>{unitChoices.map((choice) => <option key={choice} value={choice}>{sellingUnitLabel(choice)}</option>)}</select></label>}
                {type === "wholesale" && <label>Giá bán / {sellingUnitLabel(unit)}<FormattedNumberInput min="0" step="1000" value={line.unitPrice} onChange={(event) => setLine(line.id, { unitPrice: event.target.value })} placeholder="Chưa báo giá" /></label>}
                <button type="button" onClick={() => removeLine(line.id)} disabled={lines.length === 1} aria-label="Xóa sản phẩm"><Minus /></button>
                {type === "wholesale" && product && unit !== catalogSellingUnit(product) && <p className={styles.unitHint}>Đơn dùng {sellingUnitLabel(unit)}; danh mục bán theo {sellingUnitLabel(catalogSellingUnit(product))}. Kiểm tra số lượng và giá theo đơn vị đã chọn.</p>}
              </div>})}
            </div>
            <button className={styles.addLine} type="button" onClick={() => setLines((current) => [...current, blankLine()])}><Plus /> Thêm sản phẩm</button>
          </section>
          <SaleTermsFields rate={rate} recipient={recipient} onRate={setRate} onRecipient={setRecipient} base={estimatedTotal}/>
          <section className={styles.section}>
            <div className={styles.sectionTitle}><span>03</span><h3>Ghi chú</h3></div>
            <label className={styles.note}>Thông tin cần nhớ<textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Yêu cầu giao hàng, đóng gói, xuất hóa đơn…" /></label>
          </section>
        </> : <section className={styles.review}>
          <p className={styles.reviewIntro}>{sourceOrder ? `Đơn đặt lại từ ${sourceOrder.id} sẽ` : "Sau khi xác nhận, đơn sẽ"} vào bước <b>Đơn mới</b>{type === "retail" ? " và tồn kho sẽ được trừ ngay" : ""}.</p>
          <dl>
            <div><dt>Loại đơn</dt><dd>{type === "retail" ? "Đơn lẻ" : "Đơn sỉ"}</dd></div>
            <div><dt>Khách hàng</dt><dd>{customerName.trim()}</dd></div>
            <div><dt>Liên hệ</dt><dd>{contact.trim()}</dd></div>
            <div><dt>Giao đến</dt><dd>{address.trim() || "Chưa ghi địa chỉ"}</dd></div>
            <div><dt>VAT cộng thêm</dt><dd>{rate}%</dd></div><div><dt>Nhận tiền</dt><dd>{RECIPIENTS[recipient]}</dd></div>
            <div><dt>Thanh toán</dt><dd>{paymentMethod === "cash" ? "Tiền mặt" : "Chuyển khoản QR"}</dd></div>
          </dl>
          <div className={styles.reviewLines}>
            {selectedLines.map((line) => <article key={line.id}>
              <span><b>{line.product.name.vi || line.product.name.en}{line.product.weight ? ` · ${line.product.weight}` : ""}</b><small>{line.qty} {sellingUnitLabel(line.unit)} × {line.price === null ? "chưa báo giá" : formatMoney(line.price)}</small></span>
              <b>{line.price === null ? "—" : formatMoney(line.price * line.qty)}</b>
            </article>)}
          </div>
          {note.trim() && <div className={styles.reviewNote}><span>Ghi chú</span><p>{note.trim()}</p></div>}
          <button className={styles.backToEdit} type="button" disabled={saving||["read_failed","uncertain","created"].includes(submissionState)} onClick={() => setStep("edit")}><ArrowLeft /> Quay lại chỉnh đơn</button>
        </section>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <footer className={styles.footer}>
          <div><span>{unitSummary}</span><b>{estimatedTotal === null ? "Chưa đủ giá" : formatMoney(saleAmounts(estimatedTotal,rate).total)}</b></div>
          <button type="submit" disabled={!canReview||submissionState==="uncertain"||submissionState==="created"}>{saving ? "Đang xử lý…" : submissionState==="read_failed" ? "Tải đơn vừa tạo" : step === "edit" ? "Kiểm tra đơn" : "Xác nhận tạo đơn"}<ArrowMark /></button>
        </footer>
      </form>
    </aside>
  </div>;
}

function ArrowMark() {
  return <span aria-hidden="true">→</span>;
}
