export const GIFT_BOXES = [
  {
    id: "dong-hong",
    shell: 1_000_000,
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
    shell: 1_500_000,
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
    shell: 680_000,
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
    shell: 350_000,
    name: { vi: "Huyền Kim", en: "Deep Green" },
    detail: { vi: "Nắp xanh lục đậm", en: "Deep green lid with gold trim" },
    story: {
      vi: "Đường viền vàng mảnh chạy dọc theo nắp hộp xanh lục đậm. Ngay giữa mép hộp, một mũi tên nhỏ đánh dấu nơi mở quà.",
      en: "A fine gold line traces the edge of the glossy deep green lid. At the centre, a small gold arrow marks where to lift it.",
    },
    alt: { vi: "Mép nắp hộp xanh lục đậm có đường viền và mũi tên màu vàng", en: "Glossy deep green lid with gold trim and a small gold arrow" },
  },
];

export const GIFT_TEAS = [
  { id: "shan-co-thu", name: { vi: "Trà Shan cổ thụ", en: "Ancient Shan tea" }, perKg: 650_000 },
  { id: "luc-tra-sen", name: { vi: "Lục trà sen", en: "Lotus green tea" }, perKg: 1_500_000 },
  { id: "bach-tra-tien", name: { vi: "Bạch trà tiên", en: "Bạch Trà Tiên white tea" }, perKg: 3_200_000 },
  { id: "bach-mau-don", name: { vi: "Bạch mẫu đơn", en: "White Peony" }, perKg: 3_500_000 },
  { id: "mong-rong", name: { vi: "Trà móng rồng", en: "Dragon Claw tea" }, perKg: 5_000_000 },
  { id: "sen-3-lan", name: { vi: "Lục trà dệt gạo sen 3 lần", en: "Lotus green tea · 3 scentings" }, perKg: 15_000_000 },
  { id: "sen-7-lan", name: { vi: "Lục trà dệt gạo sen 7 lần", en: "Lotus green tea · 7 scentings" }, perKg: 30_000_000 },
  { id: "pho-nhi-2002", name: { vi: "Phổ Nhĩ chín 2002", en: "2002 ripe Pu-erh" }, perCake: 20_000_000 },
];

// A suggested set fixes the presentation and portion. Customers can swap the tea.
function giftSet(id, boxId, teaId, grams, sachets) {
  return {
    id,
    box: GIFT_BOXES.find(item => item.id === boxId),
    tea: GIFT_TEAS.find(item => item.id === teaId),
    grams,
    pack: sachets
      ? { vi: `${sachets} gói × ${grams / sachets} g · ${grams} g trà`, en: `${sachets} × ${grams / sachets} g sachets · ${grams} g of tea` }
      : { vi: `${grams} g trà`, en: `${grams} g of tea` },
  };
}

export const GIFT_SETS = [
  giftSet("luc-sen", "huyen-kim", "luc-tra-sen", 120, 12),
  giftSet("may-tien", "van-may", "bach-tra-tien", 120, 12),
  giftSet("dong-shan", "dong-hong", "shan-co-thu", 200),
  giftSet("go-mong-rong", "van-go", "mong-rong", 300),
  giftSet("go-sen", "van-go", "sen-3-lan", 230),
];

export function findGiftSet(boxId, setId) {
  return GIFT_SETS.find(item => item.box.id === boxId && (setId === undefined || item.id === setId));
}

const vnd = new Intl.NumberFormat("vi-VN");

function giftMoney(amount) {
  return vnd.format(amount) + " ₫";
}

export function teaRate(tea, lang) {
  return tea.perCake
    ? giftMoney(tea.perCake) + (lang === "vi" ? "/bánh" : "/cake")
    : giftMoney(tea.perKg) + "/kg";
}

// A price per cake cannot be prorated without a confirmed cake weight.
export function giftEstimate(set, tea, quantity, lang) {
  const shell = giftMoney(set.box.shell);
  if (tea.perCake) {
    const pending = lang === "vi" ? "Chờ báo giá" : "On request";
    return { shell, teaCost: pending, unit: pending, total: pending };
  }
  const teaCost = Math.round(tea.perKg * set.grams / 1000);
  const unit = set.box.shell + teaCost;
  return { shell, teaCost: giftMoney(teaCost), unit: giftMoney(unit), total: giftMoney(unit * quantity) };
}

export const MAX_GIFT_QUANTITY = 9999;
export const GIFT_NOTE_LIMIT = 200;

export function validGiftQuantity(value) {
  return Number.isInteger(value) && value >= 1 && value <= MAX_GIFT_QUANTITY;
}
