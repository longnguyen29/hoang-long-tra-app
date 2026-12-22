// Estimates include both tea and packaging. The final quote depends on tea choice.
const sachets = { vi: "12 gói × 10 g · 120 g trà", en: "12 × 10 g sachets · 120 g of tea" };
export const GIFT_BOXES = [
  {
    id: "dong-hong",
    price: 3_000_000,
    pack: { vi: "Khoảng 200–300 g trà", en: "Around 200–300 g of tea" },
    name: { vi: "Đồng Hồng", en: "Rose Gold" },
    detail: { vi: "Hộp vàng lớn", en: "Large gold box" },
    story: {
      vi: "Hai hũ trà bo tròn bắt sáng dưới nắp hộp màu kem. Ánh hồng dịu của hũ trà làm nổi bật những đường vân dập nổi trên nắp.",
      en: "Lift the cream lid and the curved edges of the tea tins catch the light. A fine embossed pattern lines the inside of the lid.",
    },
    alt: { vi: "Hai hũ trà màu đồng hồng bên dưới nắp hộp màu kem dập nổi", en: "Rose-gold tea tins beneath a cream lid with embossed lines" },
  },
  {
    id: "van-go",
    price: 3_000_000, maxPrice: 5_000_000,
    pack: { vi: "Giá tùy loại trà · Lượng trà theo báo giá", en: "Price varies by tea · Weight confirmed on request" },
    name: { vi: "Vân Gỗ", en: "Woodgrain" },
    detail: { vi: "Hộp gỗ có ẩm kế", en: "Wooden box with hygrometer" },
    story: {
      vi: "Giữa những đường vân màu hổ phách là mặt ẩm kế tròn, viền vàng. Một chi tiết dành cho người thích chăm chút góc trà của mình.",
      en: "A round hygrometer sits among swirls of amber grain. Its gold rim frames a small dial for the tea lover who keeps an eye on humidity.",
    },
    alt: { vi: "Ẩm kế mặt trắng viền vàng trên nền vân gỗ màu hổ phách", en: "White hygrometer dial with a gold rim set into amber woodgrain" },
  },
  {
    id: "van-may",
    price: 1_000_000,
    pack: sachets,
    name: { vi: "Vân Mây", en: "Cloud Motif" },
    detail: { vi: "Hộp gỗ ngăn kéo", en: "Wooden drawer box" },
    story: {
      vi: "Từng lớp mây vàng trải trên nền vải đỏ thẫm. Kéo nhẹ tay nắm chữ nhật để mở ngăn quà, như mở một ngăn tủ nhỏ trong phòng trà.",
      en: "Rows of golden clouds run across deep red fabric. A slim rectangular pull opens the gift like a drawer in a tea cabinet.",
    },
    alt: { vi: "Tay kéo trên mặt ngăn màu đỏ có hoạ tiết mây vàng", en: "Slim drawer pull against a gold cloud pattern on red fabric" },
  },
  {
    id: "huyen-kim",
    price: 500_000, maxPrice: 860_000,
    pack: sachets,
    name: { vi: "Huyền Kim", en: "Deep Green" },
    detail: { vi: "Nắp xanh lục đậm", en: "Deep green lid with gold trim" },
    story: {
      vi: "Đường viền vàng mảnh chạy dọc theo nắp hộp xanh lục đậm. Ngay giữa mép hộp, một mũi tên nhỏ đánh dấu nơi mở quà.",
      en: "A fine gold line traces the edge of the glossy deep green lid. At the centre, a small gold arrow marks where to lift it.",
    },
    alt: { vi: "Mép nắp hộp xanh lục đậm có đường viền và mũi tên màu vàng", en: "Glossy deep green lid with gold trim and a small gold arrow" },
  },
];

const vnd = new Intl.NumberFormat("vi-VN");

export function giftPriceLabel(box, quantity) {
  const low = vnd.format(box.price * quantity);
  if (box.maxPrice) return `${low} – ${vnd.format(box.maxPrice * quantity)} ₫`;
  return `${low} ₫`;
}

// Tea preferences for a quote, independent of retail pack sizes.
export const GIFT_TEAS = [
  {
    id: "first-tea",
    name: { vi: "Lục & Bạch", en: "Green & White" },
    contents: { vi: "Lục Trà Shan · Bạch Mẫu Đơn", en: "Shan green · White Peony" },
  },
  {
    id: "weekend",
    name: { vi: "Bạch & Phổ Nhĩ", en: "White & Pu-erh" },
    contents: { vi: "Bạch Mẫu Đơn · Phổ Nhĩ", en: "White Peony · Pu-erh" },
  },
  {
    id: "lotus-and-white",
    name: { vi: "Sen & Bạch", en: "Lotus & White" },
    contents: { vi: "Trà Gạo Sen 3 Lần · Bạch Mẫu Đơn", en: "Lotus tea (3 scentings) · White Peony" },
  },
  {
    id: "custom",
    name: { vi: "Tư vấn chọn trà", en: "Help me choose" },
    contents: { vi: "Chọn theo gu và ngân sách riêng", en: "Match the recipient’s taste and your budget" },
  },
];

export const MAX_GIFT_QUANTITY = 9999;
export const GIFT_NOTE_LIMIT = 200;

export function validGiftQuantity(value) {
  return Number.isInteger(value) && value >= 1 && value <= MAX_GIFT_QUANTITY;
}
