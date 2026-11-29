import { VAT_RATES, RECIPIENTS, saleAmounts } from "@/lib/sale-terms";

export default function SaleTermsFields({ rate, recipient, onRate, onRecipient, base, disabled }) {
  const {tax,total} = saleAmounts(base,rate);
  const money = value => Number(value).toLocaleString("vi-VN") + " ₫";
  return <fieldset disabled={disabled} style={{display:"grid",gap:10,marginBlock:12,padding:12,border:"1px solid var(--color-rule)"}}>
    <legend>Giá bán và thanh toán</legend>
    <label>VAT cộng vào giá bán <select value={rate} onChange={e=>onRate(Number(e.target.value))}>
      {VAT_RATES.map(v=><option key={v} value={v}>{v ? "+ VAT "+v+"%" : "Không cộng thêm VAT"}</option>)}
    </select></label>
    <label>Tài khoản nhận tiền <select value={recipient} onChange={e=>onRecipient(e.target.value)}>
      {Object.entries(RECIPIENTS).map(([id,name])=><option key={id} value={id}>{name}</option>)}
    </select></label>
    {rate>0 && total!==null && <small>Giá trước VAT {money(base)} + VAT {money(tax)} = <b>{money(total)}</b></small>}
  </fieldset>;
}
