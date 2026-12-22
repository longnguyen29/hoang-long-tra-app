const sachets = { vi: "15–20 gói × 10 g · 150–200 g trà", en: "15–20 sachets of 10 g each · 150–200 g of tea" };
const large = { vi: "Khoảng 200–300 g trà", en: "Around 200–300 g of tea" };
const lotus = { vi: "Lục Trà Hoa Sen", en: "Lotus Blossom Green Tea" };
const whiteTea = { vi: "Bạch Mẫu Đơn hoặc Bạch Trà Tiên", en: "White Peony or Bạch Trà Tiên white tea" };
const confirmTea = { vi: "Hoàng Long sẽ xác nhận loại trà trong hộp khi chốt đơn.", en: "We’ll confirm which tea is included before you order." };

export const GIFT_TIERS = [
  { id: "standard", vi: "Tiêu chuẩn", en: "Standard" },
  { id: "premium", vi: "Premium", en: "Premium" },
];

export const GIFT_BOXES = [
  {
    id: "huyen-kim",
    pack: sachets,
    standard: { price: 500_000, tea: lotus },
    premium: { price: 850_000, tea: whiteTea, note: confirmTea },
    name: { vi: "Huyền Kim", en: "Deep Green" },
    detail: { vi: "Nắp xanh lục đậm", en: "Deep green lid with gold trim" },
    story: {
      vi: "Đường viền vàng mảnh chạy dọc theo nắp hộp xanh lục đậm. Ngay giữa mép hộp, một mũi tên nhỏ đánh dấu nơi mở quà.",
      en: "A fine gold line traces the edge of the glossy deep green lid. At the centre, a small gold arrow marks where to lift it.",
    },
    alt: { vi: "Mép nắp hộp xanh lục đậm có đường viền và mũi tên màu vàng", en: "Glossy deep green lid with gold trim and a small gold arrow" },
    detailAlt: { vi: "Mặt trước hộp Huyền Kim xanh lục đậm, viền vàng và dải bạc ngang thân hộp", en: "Front of the deep green box with gold trim and a silver band" },
  },
  {
    id: "van-may",
    pack: sachets,
    standard: { price: 1_000_000, tea: lotus },
    premium: { price: 1_350_000, tea: whiteTea, note: confirmTea },
    name: { vi: "Vân Mây", en: "Cloud Motif" },
    detail: { vi: "Hộp gỗ ngăn kéo", en: "Wooden drawer box" },
    story: {
      vi: "Từng lớp mây vàng trải trên nền vải đỏ thẫm. Kéo nhẹ tay nắm chữ nhật để mở ngăn quà, như mở một ngăn tủ nhỏ trong phòng trà.",
      en: "Rows of golden clouds run across deep red fabric. A slim rectangular pull opens the gift like a drawer in a tea cabinet.",
    },
    alt: { vi: "Tay kéo trên mặt ngăn màu đỏ có hoạ tiết mây vàng", en: "Slim drawer pull against a gold cloud pattern on red fabric" },
    detailAlt: { vi: "Khay đỏ dập vân mây bên dưới mép gỗ của ngăn kéo Vân Mây", en: "Red tray embossed with clouds beneath the wooden drawer edge" },
  },
  {
    id: "dong-hong",
    pack: large,
    standard: { price: 1_500_000, tea: { vi: "Lục Trà Sen và Lục Trà Lài", en: "Lotus Green Tea and Jasmine Green Tea" } },
    premium: { price: 2_500_000, tea: { vi: "Trà Móng Rồng và Bạch Trà Tiên", en: "Dragon Claw tea and Bạch Trà Tiên white tea" } },
    name: { vi: "Đồng Hồng", en: "Rose Gold" },
    detail: { vi: "Hộp vàng lớn", en: "Large gold box" },
    story: {
      vi: "Hai hũ trà bo tròn bắt sáng dưới nắp hộp màu kem. Ánh hồng dịu của hũ trà làm nổi bật những đường vân dập nổi trên nắp.",
      en: "Lift the cream lid and the curved edges of the tea tins catch the light. A fine embossed pattern lines the inside of the lid.",
    },
    alt: { vi: "Hai hũ trà màu đồng hồng bên dưới nắp hộp màu kem dập nổi", en: "Rose-gold tea tins beneath a cream lid with embossed lines" },
    detailAlt: { vi: "Góc hộp Đồng Hồng với nắp vàng hé mở và dải ruy băng đen", en: "Champagne gold box corner with the lid ajar and a black ribbon tab" },
  },
  {
    id: "van-go",
    pack: large,
    standard: {
      price: 3_000_000,
      tea: { vi: "Phổ Nhĩ Sống, Trà Móng Rồng hoặc Bạch Trà Tiên", en: "Raw Pu-erh, Dragon Claw tea or Bạch Trà Tiên white tea" },
      note: confirmTea,
    },
    premium: {
      price: 5_000_000,
      tea: { vi: "Lục Trà Dệt Gạo Sen · Ướp thủ công 3 lần", en: "Green tea hand-scented with lotus anthers in 3 rounds" },
      note: {
        vi: "Gạo sen là phần bao phấn của hoa sen dùng để ướp trà.",
        en: "Lotus anthers are the pollen-bearing parts of the flower used to scent the tea.",
      },
    },
    name: { vi: "Vân Gỗ", en: "Woodgrain" },
    detail: { vi: "Hộp gỗ có ẩm kế", en: "Wooden box with hygrometer" },
    story: {
      vi: "Giữa những đường vân màu hổ phách là mặt ẩm kế tròn, viền vàng. Một chi tiết dành cho người thích chăm chút góc trà của mình.",
      en: "A round hygrometer sits among swirls of amber grain. Its gold rim frames a small dial for the tea lover who keeps an eye on humidity.",
    },
    alt: { vi: "Ẩm kế mặt trắng viền vàng trên nền vân gỗ màu hổ phách", en: "White hygrometer dial with a gold rim set into amber woodgrain" },
    detailAlt: { vi: "Khóa đồng và tua vàng phía trên ẩm kế của hộp Vân Gỗ", en: "Brass clasp and yellow tassel above the hygrometer on the woodgrain box" },
  },
];

export function giftProductId(box, tier) {
  return `gift-box-${box.id}-${tier.id}`;
}

export const GIFT_INCLUDES = {
  vi: "Mỗi hộp quà gồm trà và 1 túi xách đi kèm.",
  en: "Each gift box includes tea and one gift bag.",
};

export function giftBags(quantity, locale) {
  return locale === "vi"
    ? `Kèm ${quantity} túi xách`
    : `Includes ${quantity} gift ${quantity === 1 ? "bag" : "bags"}`;
}

export function giftPack(product, locale) {
  return GIFT_BOXES.find(box => GIFT_TIERS.some(tier => giftProductId(box, tier) === product.id))?.pack[locale];
}

export function isGiftProduct(product) {
  return product.id.startsWith("gift-box-");
}

const vnd = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

export function giftMoney(amount) {
  return vnd.format(amount);
}

export const MAX_GIFT_QUANTITY = 9999;
export const GIFT_NOTE_LIMIT = 200;

export function validGiftQuantity(value) {
  return Number.isInteger(value) && value >= 1 && value <= MAX_GIFT_QUANTITY;
}
