"use client";

// Đặt trà theo yêu cầu — a buyer composes their own tea, step by step, and sees it change.
import { useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLocale } from "@/components/i18n/LocaleProvider";
import PublicSiteHeader from "./PublicSiteHeader";
import {
  TEA_STYLES, PLUCKS, TREES, GRADES, SEASONS, SHAPES, LEAF_SIZES, DRYING, SCENTS, PACKS, PACK_SIZES, LIMITS, DEFAULT_SPEC,
  withStyle, teaVisual, specLabels,
} from "@/lib/custom-tea";
import { estimatePrice } from "@/lib/custom-tea-pricing";
import styles from "./CustomTeaBuilder.module.css";

const PRESETS = [
  { id: "honey", vi: "Hồng trà mật cổ thụ", en: "Ancient-tree honey black", spec: { ...DEFAULT_SPEC } },
  { id: "bud", vi: "Lục trà búp Shan", en: "Shan bud green", spec: { ...DEFAULT_SPEC, style: "green", oxidation: 3, pluck: "bud1", shape: "straight", drying: "machine", temp: 80, dryHours: 2, moisture: 4.5, pack: "tin" } },
  { id: "white", vi: "Bạch trà tuyết", en: "Snow white tea", spec: { ...DEFAULT_SPEC, style: "white", oxidation: 12, pluck: "bud", shape: "straight", drying: "sun", temp: null, dryHours: 24, moisture: 5, pack: "gift", size: "50g" } },
  { id: "lotus", vi: "Lục trà ướp sen 3 lần", en: "Lotus green, 3 infusions", spec: { ...DEFAULT_SPEC, style: "green", oxidation: 3, pluck: "bud2", shape: "curl", drying: "machine", temp: 80, dryHours: 2, scent: "lotus", ratio: 100, hours: 12, infusions: 3, pack: "gift", size: "100g", quantity: 5 } },
  { id: "magnolia", vi: "Lục trà ngọc lan", en: "Magnolia green", spec: { ...DEFAULT_SPEC, style: "green", oxidation: 4, tree: "shan", pluck: "bud2", shape: "curl", drying: "machine", temp: 85, dryHours: 3, scent: "magnolia", ratio: 30, hours: 12, infusions: 1, pack: "kraft", size: "250g", quantity: 30 } },
  { id: "sunblack", vi: "Hồng trà phơi nắng", en: "Sun-dried black", spec: { ...DEFAULT_SPEC, oxidation: 95, drying: "sun", temp: null, dryHours: 36, tree: "shan" } },
  { id: "toasty", vi: "Hồng trà hỏa cao", en: "High-fired black", spec: { ...DEFAULT_SPEC, oxidation: 96, drying: "machine", temp: 115, dryHours: 5, tree: "shan" } },
  { id: "bar", vi: "Trà nền pha chế", en: "Brewing-bar base", spec: { ...DEFAULT_SPEC, tree: "midland", pluck: "bud3", shape: "curl", leafSize: "broken", drying: "machine", temp: 95, dryHours: 2, season: "any", pack: "bulk", size: "bulk", quantity: 100 } },
];

const T = {
  vi: {
    eyebrow: "Đặt trà theo yêu cầu · Shan Tuyết Hà Giang",
    title: "Trà của riêng bạn,", titleEm: "làm từ búp đến bao bì.",
    intro: "Chọn nguyên liệu, mức lên men, cách sấy, độ ẩm, hương ướp và quy cách đóng gói. Hình minh hoạ thay đổi theo từng lựa chọn. Nhà gửi mẫu thử và báo giá trước khi sản xuất.",
    presets: "Bắt đầu từ một cấu hình gợi ý",
    s1: "Nguyên liệu", s2: "Chế biến", s3: "Sấy & độ ẩm", s4: "Ướp hương", s5: "Đóng gói & số lượng", s6: "Gửi yêu cầu",
    style: "Loại trà", oxidation: "Mức lên men", tree: "Nguồn cây", pluck: "Tiêu chuẩn hái", grade: "Phẩm cấp lá", season: "Vụ hái",
    shape: "Dáng cánh trà", leafSize: "Kích cỡ cánh trà", drying: "Phương pháp sấy", temp: "Nhiệt độ sấy", dryHours: "Thời gian sấy", sunHours: "Thời gian phơi", dryHint: { machine: "Sấy máy giá mềm hơn. Nhiệt cao cho hương rang, vị đậm; nhiệt thấp giữ hương tươi.", sun: "Phơi nắng tự nhiên, vị ngọt mềm, giá cao hơn. Thời gian phơi phụ thuộc thời tiết." }, lowTemp: "Hương tươi", highTemp: "Hương rang", moisture: "Độ ẩm thành phẩm",
    light: "Nhẹ", heavy: "Đậm", scent: "Loại hoa ướp", ratio: "Tỉ lệ hoa / trà mỗi lần", hours: "Thời gian ủ mỗi lần", infusions: "Số lần ướp", hoursUnit: " giờ", timesUnit: " lần", minInf: "tối thiểu",
    scentHint: "Hoa càng nhiều, ủ càng lâu và ướp càng nhiều lần thì hương càng sâu và giá càng cao.",
    price: "Giá tham khảo", perKg: "/ kg", perPack: "/ gói", total: "Tổng đơn ước tính", priceNote: "Giá tham khảo theo cấu hình, chưa gồm vận chuyển. Nhà xác nhận giá chính thức trong báo giá.",
    lineTea: "Trà nền (nguồn cây, hái, vụ, dáng, sấy)", lineScent: "Ướp hoa", linePack: "Bao bì", lineLabel: "In nhãn riêng", lineSetup: "Phí làm nhãn (một lần)", lineDiscount: "Chiết khấu số lượng", lineSmall: "Phụ thu gói nhỏ", lineLarge: "Giảm giá gói lớn", bulk: "bao lớn", floorFrom: "Giá khởi điểm", pack: "Bao bì", size: "Quy cách gói", quantity: "Số lượng",
    kg: "kg", packs: "gói", sacks: "bao (ước tính)", label: "In nhãn / logo riêng (private label)", exactQty: "Hoặc nhập số kg", volumeHint: "Đơn từ 500 kg trở lên được giảm giá theo bậc: 500 kg, 1.000 kg, 2.000 kg.",
    shelf: { long: "Giữ hương lâu nhất", normal: "Bảo quản tiêu chuẩn", short: "Nên dùng sớm, cần bảo quản kín" },
    fresh: "Búp tươi", dry: "Trà khô", cup: "Nước trà",
    flavour: { fresh: "Tươi mát", floral: "Hương hoa", honey: "Mật ngọt", roasted: "Hương rang", body: "Hậu vị đậm" },
    profile: "Hồ sơ hương vị dự kiến", estimate: "Minh hoạ tham khảo; mẫu thử thực tế sẽ được gửi để duyệt.",
    summary: "Phiếu cấu hình",
    name: "Tên anh/chị", business: "Đơn vị / cửa hàng (không bắt buộc)", contact: "Số Zalo hoặc email",
    consent: "Tôi đồng ý để Hoàng Long lưu thông tin trên và liên hệ báo giá cấu hình này.",
    send: "Gửi cấu hình & nhận báo giá", sending: "Đang gửi…",
    done: "Đã nhận cấu hình", doneBody: "Nhà sẽ liên hệ trong giờ làm việc để gửi mẫu thử và báo giá. Mã yêu cầu:",
    again: "Tạo cấu hình khác",
    errors: { invalid_contact: "Kiểm tra lại số Zalo hoặc email.", consent_required: "Vui lòng đồng ý lưu thông tin để gửi.", rate_limited: "Anh/chị vừa gửi nhiều yêu cầu, vui lòng chờ một lúc.", invalid_request: "Kiểm tra lại thông tin rồi gửi lại.", unavailable: "Chưa gửi được. Cấu hình vẫn còn đây; vui lòng thử lại." },
  },
  en: {
    eyebrow: "Custom tea · Shan Tuyết, Hà Giang",
    title: "Your own tea,", titleEm: "from bud to package.",
    intro: "Choose the leaf, oxidation, drying, moisture, scenting and packing. The picture changes with every choice. We send a sample and a quote before production.",
    presets: "Start from a suggested profile",
    s1: "Leaf", s2: "Processing", s3: "Drying & moisture", s4: "Scenting", s5: "Packing & quantity", s6: "Send request",
    style: "Tea type", oxidation: "Oxidation", tree: "Tree source", pluck: "Plucking standard", grade: "Leaf grade", season: "Harvest",
    shape: "Leaf shape", leafSize: "Leaf size", drying: "Drying method", temp: "Drying temperature", dryHours: "Drying time", sunHours: "Sun-drying time", dryHint: { machine: "Machine drying costs less. Higher heat gives toasty, bolder notes; lower heat keeps it fresh.", sun: "Natural sun-drying: soft, sweet and priced higher. Timing depends on the weather." }, lowTemp: "Fresher", highTemp: "Toastier", moisture: "Final moisture",
    light: "Light", heavy: "Heavy", scent: "Scenting flower", ratio: "Flower : tea per infusion", hours: "Hours per infusion", infusions: "Number of infusions", hoursUnit: " h", timesUnit: "×", minInf: "minimum",
    scentHint: "More flowers, longer and repeated infusions give a deeper scent and a higher price.",
    price: "Reference price", perKg: "/ kg", perPack: "/ pack", total: "Estimated order total", priceNote: "Reference price for this spec, excluding shipping. The final price is confirmed in our quote.",
    lineTea: "Base tea (source, pick, season, shape, drying)", lineScent: "Flower scenting", linePack: "Packaging", lineLabel: "Private label", lineSetup: "Label setup (one-off)", lineDiscount: "Volume discount", lineSmall: "Small-pack surcharge", lineLarge: "Large-pack saving", bulk: "bulk", floorFrom: "Starting price", pack: "Packaging", size: "Pack size", quantity: "Quantity",
    kg: "kg", packs: "packs", sacks: "sacks (est.)", label: "Print my own label / logo (private label)", exactQty: "Or type kg", volumeHint: "Orders from 500 kg get tiered discounts at 500, 1,000 and 2,000 kg.",
    shelf: { long: "Keeps aroma longest", normal: "Standard storage", short: "Use sooner; store airtight" },
    fresh: "Fresh shoot", dry: "Dry leaf", cup: "In the cup",
    flavour: { fresh: "Fresh", floral: "Floral", honey: "Honeyed", roasted: "Toasty", body: "Body" },
    profile: "Expected flavour profile", estimate: "Illustration only; a real sample is sent for approval.",
    summary: "Spec sheet",
    name: "Your name", business: "Company / shop (optional)", contact: "Zalo number or email",
    consent: "I agree that Hoàng Long may save these details and contact me with a quote.",
    send: "Send spec & get a quote", sending: "Sending…",
    done: "Spec received", doneBody: "We'll contact you during working hours with a sample and a quote. Reference:",
    again: "Build another",
    errors: { invalid_contact: "Please check your number or email.", consent_required: "Please agree to save your details.", rate_limited: "Several requests sent; please wait a little.", invalid_request: "Please check the details and try again.", unavailable: "Not sent yet. Your spec is still here; please retry." },
  },
};

function Choice({ name, items, value, onChange, lang, hint }) {
  return (
    <div className={styles.choices} role="radiogroup" aria-label={name}>
      {items.map(item => (
        <button key={item.id} type="button" role="radio" aria-checked={value === item.id} className={styles.chip} onClick={() => onChange(item.id)}>
          <b>{item[lang]}</b>{hint && item.hint && <small>{item.hint[lang]}</small>}
        </button>
      ))}
    </div>
  );
}

function Slider({ label, value, min, max, step = 1, unit = "", onChange, ends, gradient }) {
  return (
    <label className={styles.slider}>
      <span className={styles.sliderHead}><span>{label}</span><output>{value}{unit}</output></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} style={{ "--track": gradient || "var(--color-rule)" }} />
      {ends && <span className={styles.ends}><span>{ends[0]}</span><span>{ends[1]}</span></span>}
    </label>
  );
}

// Deterministic positions so the picture doesn't jitter between renders.
const SPOTS = [[-38, -18, -25], [-8, -30, 15], [24, -20, 60], [40, 6, -40], [12, 10, 100], [-22, 14, 35], [-44, 22, 75], [28, 30, -10], [-4, 34, 140]];

const LEAF_SCALE = { large: 1.3, medium: 1, small: 0.72 };
function DryLeaf({ shape, leafSize, fill, edge, downy }) {
  const pieces = SPOTS.map(([x, y, r], i) => {
    const t = `translate(${x} ${y}) rotate(${r}) scale(${LEAF_SCALE[leafSize] ?? 1})`;
    if (shape === "ball") return <g key={i} transform={`translate(${x * 0.8} ${y * 0.8})`}><circle r="9" fill={fill} stroke={edge} strokeWidth="1.5" /><path d="M-5 -2 q5 -5 9 1" stroke={edge} strokeWidth="1.2" fill="none" /></g>;
    if (shape === "straight") return <path key={i} transform={t} d="M-20 0 q20 -4 40 0 q-20 3 -40 0z" fill={fill} stroke={edge} strokeWidth="1.2" />;
    if (leafSize === "broken") return <path key={i} transform={t} d="M-7 -4 l9 -2 l6 6 l-5 6 l-9 -1z" fill={fill} stroke={edge} strokeWidth="1" />;
    if (leafSize === "dust") return <g key={i} transform={`translate(${x} ${y})`}>{[[0, 0], [6, 3], [-5, 4], [3, -5]].map(([a, b], j) => <circle key={j} cx={a} cy={b} r="2.2" fill={fill} />)}</g>;
    return <path key={i} transform={t} d="M-16 4 C-10 -10 8 -12 14 -2 C10 -6 2 -4 -2 2 C-6 6 -12 8 -16 4z" fill={fill} stroke={edge} strokeWidth="1.2" />;
  });
  return <g>{pieces}{downy && SPOTS.slice(0, 6).map(([x, y], i) => <circle key={`d${i}`} cx={x + 3} cy={y - 2} r="1.4" fill="oklch(97% 0.01 90)" opacity="0.85" />)}</g>;
}

function FreshShoot({ leaves, downy }) {
  const leaf = "M0 0 C10 -8 26 -6 34 0 C26 6 10 8 0 0z";
  return (
    <g>
      <path d="M0 60 C2 30 -2 0 0 -42" stroke="oklch(52% 0.09 135)" strokeWidth="2.5" fill="none" />
      <path d="M0 -42 C5 -52 4 -64 0 -72 C-4 -64 -5 -52 0 -42z" fill="oklch(78% 0.12 125)" stroke="oklch(55% 0.1 130)" strokeWidth="1" />
      {downy && [[-1, -60], [1, -52], [-2, -48]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.3" fill="#fff" />)}
      {Array.from({ length: leaves }, (_, i) => {
        const y = -26 + i * 26; const side = i % 2 ? -1 : 1; const s = 0.75 + i * 0.2;
        return <path key={i} d={leaf} transform={`translate(0 ${y}) scale(${side * s} ${s}) rotate(-28)`} fill={`oklch(${68 - i * 6}% 0.13 ${132 - i * 3})`} stroke="oklch(45% 0.09 135)" strokeWidth="0.8" />;
      })}
    </g>
  );
}

const BLOSSOM_SPOTS = [[-50, -34, 6], [46, -30, 7], [52, 30, 5.5], [-54, 26, 5], [0, -46, 6], [-28, 44, 4.5], [30, 46, 5], [62, -2, 4.5], [-62, -4, 4.5]];
function Blossom({ x, y, color, r = 6 }) {
  return <g transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} rx={r * 0.55} ry={r} transform={`rotate(${a}) translate(0 ${-r * 0.8})`} fill={color} stroke="oklch(70% 0.04 60)" strokeWidth="0.6" />)}<circle r={r * 0.4} fill="oklch(78% 0.13 90)" /></g>;
}

function Pack({ pack, size, label }) {
  const ink = "oklch(36% 0.035 155)";
  const tag = label ? <g><rect x="-16" y="-4" width="32" height="12" rx="2" fill="oklch(52% 0.115 72)" /><text x="0" y="5" textAnchor="middle" fontSize="7" fill="#fff" fontWeight="700">LOGO</text></g> : <text x="0" y="5" textAnchor="middle" fontSize="8" fill={ink} fontWeight="700">{size === "bulk" ? "20–35kg" : size}</text>;
  if (pack === "bulk") return <g><path d="M-34 -36 q34 -8 68 0 l6 72 q-40 8 -80 0z" fill="oklch(90% 0.02 90)" stroke="oklch(70% 0.02 90)" />{[-20, -6, 8, 22].map(y => <path key={y} d={`M-36 ${y} h72`} stroke="oklch(80% 0.02 90)" strokeWidth="0.8" />)}<g transform="translate(0 0)">{tag}</g></g>;
  if (pack === "tin") return <g><rect x="-24" y="-34" width="48" height="70" rx="4" fill="oklch(36% 0.035 155)" /><rect x="-26" y="-40" width="52" height="10" rx="3" fill="oklch(52% 0.115 72)" /><rect x="-20" y="-10" width="40" height="26" rx="2" fill="oklch(96% 0.012 82)" /><g transform="translate(0 0)">{tag}</g></g>;
  if (pack === "gift") return <g><rect x="-36" y="-24" width="72" height="56" rx="3" fill="oklch(42% 0.11 30)" /><rect x="-38" y="-32" width="76" height="12" rx="2" fill="oklch(48% 0.12 30)" /><rect x="-5" y="-32" width="10" height="64" fill="oklch(78% 0.1 85)" /><path d="M0 -32 c-14 -14 -20 0 0 0 c14 -14 20 0 0 0" fill="none" stroke="oklch(78% 0.1 85)" strokeWidth="3" /><g transform="translate(0 14)"><rect x="-18" y="-6" width="36" height="14" rx="2" fill="oklch(96% 0.012 82)" />{tag}</g></g>;
  if (pack === "pyramid") return <g>{[-20, 0, 20].map((x, i) => <g key={x} transform={`translate(${x} ${i === 1 ? -8 : 4})`}><path d="M0 -18 L15 12 L-15 12z" fill="oklch(97% 0.008 90 / 0.85)" stroke="oklch(72% 0.03 90)" /><path d="M-8 6 l4 -3 l5 2 l3 -4" stroke="oklch(45% 0.08 50)" strokeWidth="2.5" fill="none" /><path d="M0 -18 v-10" stroke="oklch(70% 0.01 90)" /><rect x="-4" y="-34" width="8" height="6" fill="oklch(52% 0.115 72)" /></g>)}<g transform="translate(0 30)">{tag}</g></g>;
  if (pack === "dustbag") return <g>{[-22, 0, 22].map((x, i) => <g key={x} transform={`translate(${x} ${i === 1 ? -6 : 4}) rotate(${(i - 1) * 8})`}><rect x="-11" y="-16" width="22" height="30" rx="2" fill="oklch(97% 0.008 90)" stroke="oklch(78% 0.022 90)" /><path d="M0 -16 v-12" stroke="oklch(70% 0.01 90)" /><rect x="-5" y="-34" width="10" height="7" fill="oklch(52% 0.115 72)" /></g>)}<g transform="translate(0 30)">{tag}</g></g>;
  return <g><path d="M-28 -36 h56 l4 72 h-64z" fill="oklch(70% 0.07 70)" stroke="oklch(55% 0.06 65)" /><rect x="-28" y="-40" width="56" height="6" fill="oklch(62% 0.07 68)" /><path d="M-26 -28 h52" stroke="oklch(55% 0.06 65)" strokeDasharray="3 2" /><rect x="-20" y="-6" width="40" height="22" rx="2" fill="oklch(96% 0.012 82)" /><g transform="translate(0 4)">{tag}</g></g>;
}

function TeaScene({ spec, visual, t }) {
  const leaves = PLUCKS.find(p => p.id === spec.pluck)?.leaves ?? 2;
  return (
    <svg viewBox="0 0 420 200" className={styles.scene} role="img" aria-label={`${t.fresh}, ${t.dry}, ${t.cup}`}>
      <defs>
        <radialGradient id="cupShine" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <g transform="translate(70 100)"><FreshShoot leaves={leaves} downy={visual.downy} /></g>
      <g transform="translate(210 100)">
        <ellipse cx="0" cy="44" rx="62" ry="10" fill="oklch(88% 0.021 82)" />
        <DryLeaf shape={spec.shape} leafSize={spec.leafSize} fill={visual.leaf} edge={visual.leafEdge} downy={visual.downy} />
        {visual.blossoms > 0 && BLOSSOM_SPOTS.slice(0, visual.blossoms).map(([x, y, r], i) => <Blossom key={i} x={x} y={y} color={visual.blossomColor} r={r} />)}
      </g>
      <g transform="translate(345 110)">
        {[0, 1, 2].map(i => <path key={i} className={styles.steam} style={{ animationDelay: `${i * 0.6}s`, opacity: 0.25 + visual.smoke * 0.5 }} d={`M${-16 + i * 16} -40 c-6 -12 6 -18 0 -30 c-6 -12 6 -18 0 -28`} stroke={visual.smoke > 0.4 ? "oklch(55% 0.01 80)" : "oklch(80% 0.01 80)"} strokeWidth="2.2" fill="none" strokeLinecap="round" />)}
        <path d="M-48 -32 h96 c0 44 -20 70 -48 70 c-28 0 -48 -26 -48 -70z" fill="oklch(97% 0.008 90)" stroke="oklch(78% 0.022 90)" strokeWidth="1.5" />
        <ellipse cx="0" cy="-32" rx="48" ry="9" fill="oklch(97% 0.008 90)" stroke="oklch(78% 0.022 90)" strokeWidth="1.5" />
        <ellipse cx="0" cy="-30" rx="43" ry="7" fill={visual.cup} className={styles.liquor} />
        <ellipse cx="0" cy="-30" rx="43" ry="7" fill="url(#cupShine)" />
      </g>
      <g className={styles.sceneLabels} fontSize="11">
        <text x="70" y="192" textAnchor="middle">{t.fresh}</text>
        <text x="210" y="192" textAnchor="middle">{t.dry}</text>
        <text x="345" y="192" textAnchor="middle">{t.cup}</text>
      </g>
    </svg>
  );
}

function packCount(spec, t) {
  if (spec.size === "bulk") return `${spec.quantity} ${t.kg} · ${Math.max(1, Math.ceil(spec.quantity / 30))} ${t.sacks}`;
  const grams = spec.size === "1kg" ? 1000 : parseInt(spec.size, 10);
  return `${spec.quantity} ${t.kg} ≈ ${Math.round((spec.quantity * 1000) / grams).toLocaleString("vi-VN")} ${t.packs}`;
}

export default function CustomTeaBuilder() {
  const pathname = usePathname() || "/dat-tra-rieng";
  const { locale } = useLocale();
  const lang = locale === "en" ? "en" : "vi";
  const t = T[lang];
  const [spec, setSpec] = useState({ ...DEFAULT_SPEC });
  const [preset, setPreset] = useState("honey");
  const [form, setForm] = useState({ name: "", business: "", contact: "", website: "" });
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(null);
  const requestId = useRef("");
  const visual = useMemo(() => teaVisual(spec), [spec]);
  const labels = specLabels(spec, lang);
  const style = TEA_STYLES.find(s => s.id === spec.style);
  const scentDef = SCENTS.find(x => x.id === spec.scent);
  const price = useMemo(() => estimatePrice(spec, scentDef?.ratio || 100), [spec, scentDef]);
  const vnd = n => `${Math.round(n).toLocaleString("vi-VN")} ₫`;

  const set = patch => { setSpec(s => ({ ...s, ...patch })); setPreset(""); requestId.current = ""; setError(""); };
  // Tea bags take broken leaf (pyramid) or dust (dust bags); the buyer can still change it.
  const setPack = id => set({ pack: id, size: id === "bulk" ? "bulk" : (spec.size === "bulk" ? "100g" : spec.size),
    ...(id === "dustbag" ? { leafSize: "dust" } : id === "pyramid" && ["large", "medium"].includes(spec.leafSize) ? { leafSize: "broken" } : {}) });

  async function submit(event) {
    event.preventDefault();
    if (sending) return;
    if (!consent) { setError("consent_required"); return; }
    setSending(true); setError("");
    try {
      if (!requestId.current) requestId.current = crypto.randomUUID();
      const response = await fetch("/api/custom-tea-enquiries", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: requestId.current, name: form.name, business: form.business, contact: form.contact, website: form.website, consent: true, spec, page: pathname }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.ok === true && result.requestId === requestId.current) setSaved({ reference: result.reference });
      else setError(t.errors[result.error] ? result.error : "unavailable");
    } catch { setError("unavailable"); }
    finally { setSending(false); }
  }

  const oxGradient = "linear-gradient(90deg, oklch(62% 0.11 135), oklch(60% 0.11 95) 35%, oklch(50% 0.12 60) 70%, oklch(32% 0.07 40))";
  const shelfTone = visual.shelf === "long" ? styles.good : visual.shelf === "normal" ? styles.ok : styles.warn;

  return (
    <>
      <PublicSiteHeader />
      <main className={styles.page} id="noi-dung">
        <header className={styles.hero}>
          <p className={styles.eyebrow}>{t.eyebrow}</p>
          <h1>{t.title} <em>{t.titleEm}</em></h1>
          <p className={styles.intro}>{t.intro}</p>
          <div className={styles.presets}>
            <span>{t.presets}</span>
            <div className={styles.choices}>
              {PRESETS.map(p => (
                <button key={p.id} type="button" className={styles.chip} aria-pressed={preset === p.id}
                  onClick={() => { setSpec({ ...p.spec }); setPreset(p.id); requestId.current = ""; }}>
                  <b>{p[lang]}</b>
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className={styles.studio}>
          <aside className={styles.preview} aria-live="polite">
            <TeaScene spec={spec} visual={visual} t={t} />
            <div className={styles.previewTitle}>
              <strong>{labels.style} · {spec.oxidation}%</strong>
              <span>{labels.tree} · {labels.pluck} · {labels.grade}</span>
            </div>
            <div className={styles.packRow}>
              <svg viewBox="-45 -45 90 90" className={styles.packArt} role="img" aria-label={labels.pack}><Pack pack={spec.pack} size={spec.size} label={spec.label} /></svg>
              <div><strong>{labels.pack}{spec.pack !== "bulk" ? ` · ${spec.size}` : ""}</strong><span>{packCount(spec, t)}</span>{spec.scent !== "none" && <span>{labels.scent}</span>}</div>
            </div>
            <div className={styles.price}>
              <span className={styles.meterLabel}>{t.price}</span>
              <strong>{vnd(price.perKg)}<small> {t.perKg}</small></strong>
              {price.perPack && <span>{vnd(price.perPack)} {t.perPack} · {spec.size}</span>}
              {price.lines.floor > 0 && <span>{t.floorFrom} {vnd(price.lines.floor)}/kg</span>}
            </div>
            <div className={styles.meter}>
              <span className={styles.meterLabel}>{t.oxidation}</span>
              <div className={styles.track} style={{ background: oxGradient }}><i style={{ left: `${spec.oxidation}%` }} /></div>
            </div>
            <div className={styles.meter}>
              <span className={styles.meterLabel}>{t.moisture} · {spec.moisture}%</span>
              <div className={`${styles.track} ${styles.moistTrack}`}><i style={{ left: `${((spec.moisture - 3) / 5) * 100}%` }} /></div>
              <span className={`${styles.shelf} ${shelfTone}`}>{t.shelf[visual.shelf]}</span>
            </div>
            <div className={styles.profile}>
              <span className={styles.meterLabel}>{t.profile}</span>
              {Object.entries(visual.flavour).map(([key, value]) => (
                <div key={key} className={styles.bar}><span>{t.flavour[key]}</span><div><i style={{ width: `${value}%` }} /></div></div>
              ))}
            </div>
            <p className={styles.fine}>{t.estimate}</p>
          </aside>

          <div className={styles.steps}>
            <section className={styles.step}>
              <h2><span>01</span>{t.s1}</h2>
              <h3>{t.tree}</h3>
              <Choice name={t.tree} items={TREES} value={spec.tree} onChange={id => set({ tree: id })} lang={lang} hint />
              <h3>{t.pluck}</h3>
              <Choice name={t.pluck} items={PLUCKS} value={spec.pluck} onChange={id => set({ pluck: id })} lang={lang} />
              <h3>{t.grade}</h3>
              <Choice name={t.grade} items={GRADES} value={spec.grade} onChange={id => set({ grade: id })} lang={lang} hint />
              <h3>{t.season}</h3>
              <Choice name={t.season} items={SEASONS} value={spec.season} onChange={id => set({ season: id })} lang={lang} />
            </section>

            <section className={styles.step}>
              <h2><span>02</span>{t.s2}</h2>
              <h3>{t.style}</h3>
              <Choice name={t.style} items={TEA_STYLES} value={spec.style} onChange={id => { setSpec(s => withStyle(s, id)); setPreset(""); requestId.current = ""; }} lang={lang} />
              <p className={styles.note}>{style?.note[lang]}</p>
              <Slider label={t.oxidation} value={spec.oxidation} min={style.oxidation[0]} max={style.oxidation[1]} unit="%" onChange={v => set({ oxidation: v })} ends={[`${style.oxidation[0]}%`, `${style.oxidation[1]}%`]} gradient={oxGradient} />
              <h3>{t.shape}</h3>
              <Choice name={t.shape} items={SHAPES} value={spec.shape} onChange={id => set({ shape: id })} lang={lang} />
              <h3>{t.leafSize}</h3>
              <Choice name={t.leafSize} items={LEAF_SIZES} value={spec.leafSize} onChange={id => set({ leafSize: id })} lang={lang} hint />
            </section>

            <section className={styles.step}>
              <h2><span>03</span>{t.s3}</h2>
              <h3>{t.drying}</h3>
              <Choice name={t.drying} items={DRYING} value={spec.drying} lang={lang} hint
                onChange={id => set(id === "machine" ? { drying: id, temp: spec.temp ?? 90, dryHours: 3 } : { drying: id, temp: null, dryHours: 12 })} />
              <p className={styles.note}>{t.dryHint[spec.drying]}</p>
              {spec.drying === "machine" ? (<>
                <Slider label={t.temp} value={spec.temp} min={LIMITS.temp[0]} max={LIMITS.temp[1]} step={5} unit="°C" onChange={v => set({ temp: v })} ends={[`60°C · ${t.lowTemp}`, `120°C · ${t.highTemp}`]} gradient="linear-gradient(90deg, oklch(70% 0.1 140), oklch(70% 0.13 80), oklch(55% 0.16 40))" />
                <Slider label={t.dryHours} value={spec.dryHours} min={LIMITS.machineHours[0]} max={LIMITS.machineHours[1]} unit={t.hoursUnit} onChange={v => set({ dryHours: v })} ends={[`1${t.hoursUnit}`, `8${t.hoursUnit}`]} />
              </>) : (
                <Slider label={t.sunHours} value={spec.dryHours} min={LIMITS.sunHours[0]} max={LIMITS.sunHours[1]} step={2} unit={t.hoursUnit} onChange={v => set({ dryHours: v })} ends={[`4${t.hoursUnit}`, `48${t.hoursUnit}`]} gradient="linear-gradient(90deg, oklch(90% 0.08 95), oklch(78% 0.15 75))" />
              )}
              <Slider label={t.moisture} value={spec.moisture} min={LIMITS.moisture[0]} max={LIMITS.moisture[1]} step={0.5} unit="%" onChange={v => set({ moisture: v })} ends={["3%", "8%"]} />
            </section>

            <section className={styles.step}>
              <h2><span>04</span>{t.s4}</h2>
              <h3>{t.scent}</h3>
              <Choice name={t.scent} items={SCENTS} value={spec.scent} onChange={id => { const f = SCENTS.find(x => x.id === id); set({ scent: id, ratio: f?.ratio || spec.ratio, infusions: Math.max(f?.minInfusions || 1, spec.infusions) }); }} lang={lang} />
              {spec.scent !== "none" && (<>
                <p className={styles.note}>{t.scentHint}</p>
                <Slider label={t.ratio} value={spec.ratio} min={LIMITS.ratio[0]} max={LIMITS.ratio[1]} step={5} unit="%" onChange={v => set({ ratio: v })} ends={["10%", "150%"]} />
                <Slider label={t.hours} value={spec.hours} min={LIMITS.hours[0]} max={LIMITS.hours[1]} unit={t.hoursUnit} onChange={v => set({ hours: v })} ends={[`4${t.hoursUnit}`, `24${t.hoursUnit}`]} />
                <h3>{t.infusions}{scentDef?.minInfusions ? ` · ${t.minInf} ${scentDef.minInfusions}` : ""}</h3>
                <Choice name={t.infusions} items={[1, 2, 3, 4, 5, 6, 7].filter(n => n >= (scentDef?.minInfusions || 1)).map(n => ({ id: n, vi: `${n} lần`, en: `${n}×` }))} value={spec.infusions} onChange={n => set({ infusions: n })} lang={lang} />
              </>)}
            </section>

            <section className={styles.step}>
              <h2><span>05</span>{t.s5}</h2>
              <h3>{t.pack}</h3>
              <Choice name={t.pack} items={PACKS} value={spec.pack} onChange={setPack} lang={lang} hint />
              {spec.pack !== "bulk" && (<>
                <h3>{t.size}</h3>
                <Choice name={t.size} items={PACK_SIZES.map(s => ({ id: s, vi: s, en: s }))} value={spec.size} onChange={id => set({ size: id })} lang={lang} />
              </>)}
              <Slider label={t.quantity} value={Math.min(spec.quantity, 2000)} min={1} max={2000} step={spec.quantity >= 100 ? 10 : 1} onChange={v => set({ quantity: v })} unit={` ${t.kg}`} ends={["1 kg", "2.000 kg"]} />
              <label className={styles.qty}><span>{t.exactQty}</span><input type="number" inputMode="numeric" min={1} max={5000} value={spec.quantity} onChange={e => { const n = Math.round(Number(e.target.value)); if (n >= 1 && n <= 5000) set({ quantity: n }); }} /><span>{t.kg}</span></label>
              <p className={styles.note}>{t.volumeHint}</p>
              <label className={styles.check}><input type="checkbox" checked={spec.label} onChange={e => set({ label: e.target.checked })} /><span>{t.label}</span></label>
            </section>

            <section className={styles.step}>
              <h2><span>06</span>{t.s6}</h2>
              <dl className={styles.sheet}>
                <div><dt>{t.style}</dt><dd>{labels.style}, {spec.oxidation}%</dd></div>
                <div><dt>{t.tree}</dt><dd>{labels.tree} · {labels.pluck} · {labels.grade} · {labels.season}</dd></div>
                <div><dt>{t.shape}</dt><dd>{labels.shape} · {labels.leafSize}</dd></div>
                <div><dt>{t.drying}</dt><dd>{labels.drying}{spec.drying === "machine" ? ` · ${spec.temp}°C` : ""} · {spec.dryHours}{t.hoursUnit} · {t.moisture.toLowerCase()} {spec.moisture}%</dd></div>
                <div><dt>{t.scent}</dt><dd>{labels.scent}{spec.scent !== "none" ? ` · ${spec.ratio}% · ${spec.hours}${t.hoursUnit} · ${spec.infusions}${t.timesUnit}` : ""}</dd></div>
                <div><dt>{t.pack}</dt><dd>{labels.pack}{spec.pack !== "bulk" ? ` · ${spec.size}` : ""}{spec.label ? ` · ${t.label.split(" (")[0]}` : ""} · {spec.quantity} {t.kg}</dd></div>
              </dl>
              <dl className={styles.sheet}>
                <div><dt>{t.lineTea}</dt><dd>{vnd(price.lines.tea)} {t.perKg}</dd></div>
                {price.lines.scent > 0 && <div><dt>{t.lineScent}</dt><dd>{vnd(price.lines.scent)} {t.perKg}</dd></div>}
                {price.lines.size !== 0 && <div><dt>{price.lines.size > 0 ? t.lineSmall : t.lineLarge} ({spec.size === "bulk" ? t.bulk : spec.size}, {price.lines.size > 0 ? "+" : "−"}{Math.round(Math.abs(price.lines.sizeFactor - 1) * 100)}%)</dt><dd>{price.lines.size > 0 ? "+" : "−"}{vnd(Math.abs(price.lines.size))} {t.perKg}</dd></div>}
                {price.lines.discount > 0 && <div><dt>{t.lineDiscount} ({Math.round(price.lines.discountRate * 100)}%)</dt><dd>−{vnd(price.lines.discount)} {t.perKg}</dd></div>}
                <div><dt>{t.linePack}</dt><dd>{vnd(price.lines.packaging)} {t.perKg}</dd></div>
                {price.lines.label > 0 && <div><dt>{t.lineLabel}</dt><dd>{vnd(price.lines.label)} {t.perKg}</dd></div>}
                {price.lines.setup > 0 && <div><dt>{t.lineSetup}</dt><dd>{vnd(price.lines.setup)}</dd></div>}
                <div className={styles.totalRow}><dt>{t.total}</dt><dd>{vnd(price.total)}<small>{vnd(price.perKg)} {t.perKg} × {spec.quantity} {t.kg}{price.packs ? ` · ${price.packs.toLocaleString("vi-VN")} ${t.packs}` : ""}</small></dd></div>
              </dl>
              <p className={styles.fine}>{t.priceNote}</p>
              {saved ? (
                <div className={styles.done} role="status">
                  <strong>{t.done}</strong>
                  <p>{t.doneBody} <b>{saved.reference}</b></p>
                  <button type="button" className={styles.secondary} onClick={() => { setSaved(null); requestId.current = ""; }}>{t.again}</button>
                </div>
              ) : (
                <form className={styles.form} onSubmit={submit} noValidate>
                  <label><span>{t.name}</span><input name="name" autoComplete="name" maxLength={80} required value={form.name} disabled={sending} onChange={e => { setForm({ ...form, name: e.target.value }); requestId.current = ""; }} /></label>
                  <label><span>{t.business}</span><input name="organization" autoComplete="organization" maxLength={120} value={form.business} disabled={sending} onChange={e => { setForm({ ...form, business: e.target.value }); requestId.current = ""; }} /></label>
                  <label><span>{t.contact}</span><input name="contact" autoComplete="tel" maxLength={160} required value={form.contact} disabled={sending} aria-invalid={error === "invalid_contact"} onChange={e => { setForm({ ...form, contact: e.target.value }); requestId.current = ""; }} /></label>
                  <input className={styles.trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} />
                  <label className={styles.check}><input type="checkbox" checked={consent} disabled={sending} onChange={e => { setConsent(e.target.checked); setError(""); }} /><span>{t.consent}</span></label>
                  {error && <p className={styles.error} role="alert">{t.errors[error]}</p>}
                  <button type="submit" className={styles.primary} disabled={sending || !form.name.trim() || !form.contact.trim()}>{sending ? t.sending : t.send}</button>
                </form>
              )}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
