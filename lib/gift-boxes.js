// Designs for a quote. Tea selection and quantities are agreed with the customer.
export const GIFT_BOXES = [
  {
    id: "dong-hong",
    name: { vi: "Đồng Hồng", en: "Rose Gold" },
    detail: { vi: "Hũ trà ánh hồng", en: "Satin-finish tins" },
    story: {
      vi: "Hai hũ trà bo tròn bắt sáng dưới nắp hộp màu kem. Ánh hồng dịu của hũ trà làm nổi bật những đường vân dập nổi trên nắp.",
      en: "Lift the cream lid and the curved edges of the tea tins catch the light. A fine embossed pattern lines the inside of the lid.",
    },
    alt: { vi: "Hai hũ trà màu đồng hồng bên dưới nắp hộp màu kem dập nổi", en: "Rose-gold tea tins beneath a cream lid with embossed lines" },
  },
  {
    id: "van-go",
    name: { vi: "Vân Gỗ", en: "Woodgrain" },
    detail: { vi: "Ẩm kế viền vàng", en: "Gold-rimmed hygrometer" },
    story: {
      vi: "Giữa những đường vân màu hổ phách là mặt ẩm kế tròn, viền vàng. Một chi tiết dành cho người thích chăm chút góc trà của mình.",
      en: "A round hygrometer sits among swirls of amber grain. Its gold rim frames a small dial for the tea lover who keeps an eye on humidity.",
    },
    alt: { vi: "Ẩm kế mặt trắng viền vàng trên nền vân gỗ màu hổ phách", en: "White hygrometer dial with a gold rim set into amber woodgrain" },
  },
  {
    id: "van-may",
    name: { vi: "Vân Mây", en: "Cloud Motif" },
    detail: { vi: "Mây vàng trên nền đỏ", en: "Gold clouds on red" },
    story: {
      vi: "Từng lớp mây vàng trải trên nền vải đỏ thẫm. Kéo nhẹ tay nắm chữ nhật để mở ngăn quà, như mở một ngăn tủ nhỏ trong phòng trà.",
      en: "Rows of golden clouds run across deep red fabric. A slim rectangular pull opens the gift like a drawer in a tea cabinet.",
    },
    alt: { vi: "Tay kéo trên mặt ngăn màu đỏ có hoạ tiết mây vàng", en: "Slim drawer pull against a gold cloud pattern on red fabric" },
  },
  {
    id: "huyen-kim",
    name: { vi: "Huyền Kim", en: "Black Gold" },
    detail: { vi: "Nắp đen viền vàng", en: "Gloss black with gold trim" },
    story: {
      vi: "Đường viền vàng mảnh chạy dọc theo nắp hộp đen bóng. Ngay giữa mép hộp, một mũi tên nhỏ đánh dấu nơi mở quà.",
      en: "A fine gold line traces the edge of the glossy black lid. At the centre, a small gold arrow marks where to lift it.",
    },
    alt: { vi: "Mép nắp hộp đen bóng có đường viền và mũi tên màu vàng", en: "Glossy black lid with gold trim and a small gold arrow" },
  },
];

// Suggestions for a bespoke quote. IDs refer to pack combinations in retail-bundles.
export const GIFT_TEAS = [
  {
    id: "first-tea",
    name: { vi: "Lục & Bạch", en: "Green & White" },
    contents: { vi: "Lục Trà Shan 200g · Bạch Mẫu Đơn 50g", en: "Shan green 200g · White Peony 50g" },
  },
  {
    id: "weekend",
    name: { vi: "Bạch & Phổ Nhĩ", en: "White & Pu-erh" },
    contents: { vi: "Bạch Mẫu Đơn 50g · Phổ Nhĩ 1 viên", en: "White Peony 50g · 1 Pu-erh piece" },
  },
  {
    id: "lotus-and-white",
    name: { vi: "Sen & Bạch", en: "Lotus & White" },
    contents: { vi: "Trà Gạo Sen 3 Lần 50g · Bạch Mẫu Đơn 50g", en: "Lotus tea (3 scentings) 50g · White Peony 50g" },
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
