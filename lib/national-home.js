// Content for the national homepage (/): Vietnamese tea as culture, history and
// national standing, written for government, trade-promotion bodies and
// representatives of the country — with one door per audience.
//
// Same rules as lib/trade-promotion.js:
//  - every national or historical statement carries a public source;
//  - Hoàng Long statements are company-declared and labelled as such;
//  - the page speaks as an enterprise, never as a state agency.

export const HOME_REVIEWED = "2026-12-07";

const SRC = {
  baolamdong: { label: "Báo Lâm Đồng · Trà – báu vật kết nối kinh tế, văn hóa và ngoại giao (12/2025)", url: "https://baolamdong.vn/print/408803.html" },
  znews: { label: "Znews · Văn hóa trà ướp hoa của người Việt", url: "https://znews.vn/vi-sao-uop-1-kg-tra-can-den-1300-bong-sen-post1695667.html" },
  phutho: { label: "Báo Phú Thọ · Xây thương hiệu, nâng giá trị chè xanh Phú Thọ", url: "https://baomoi.com/xay-thuong-hieu-nang-gia-tri-che-xanh-phu-tho-c36925218.epi" },
  vnbusiness: { label: "VnBusiness · Ngày Chè thế giới 21/5", url: "https://vnbusiness.vn/ky-niem-ngay-che-the-gioi-215-htx-che-dau-tien-o-viet-nam-co-tu-bao-gio.html" },
  suoiGiang: { label: "Báo Nhân Dân · Trà Shan tuyết Suối Giàng", url: "https://nhandan.vn/special/tra-shan-tuyet-suoi-giang-va-con-duong-lam-rang-danh-tra-Viet/index.html" },
  traSen: { label: "Báo Nhân Dân · Nghề ướp trà sen Tây Hồ là Di sản văn hóa phi vật thể quốc gia", url: "https://nhandan.vn/post-824097.html" },
  traSenVtv: { label: "VTV · West Lake lotus tea craft recognised (09/2024)", url: "https://english.vtv.vn/news/craft-of-west-lake-lotus-tea-infusion-recognised-as-national-intangible-cultural-heritage-20240916013332277.htm" },
  vanHoa: { label: "Báo Nhân Dân · Hương vị trà sen", url: "https://nhandan.vn/huong-vi-tra-sen-post825045.html" },
  vcci: { label: "VCCI · Lý do chè Việt xuất khẩu vẫn mắc kẹt ở phân khúc giá rẻ", url: "https://www.vcci.com.vn/news/ly-do-che-viet-xuat-khau-van-mac-ket-o-phan-khuc-gia-re" },
  vcciExport: { label: "VCCI · Xuất khẩu chè 2025", url: "https://www.vcci.com.vn/tin-tuc/xuat-khau-che-nang-cao-nang-luc-canh-tranh-tu-chien-luoc-dai-han" },
  priceGap: { label: "VnBusiness · Hướng đi nào giúp nâng giá trị cây chè Việt", url: "https://vnbusiness.vn/huong-di-nao-giup-nang-gia-tri-cay-che-viet.html" },
  heritageTq: { label: "TTXVN · Báo Mới (05/2026)", url: "https://baomoi.com/khoa-hoc-dong-hanh-cung-sinh-ke-vung-che-di-san-c55142398.epi" },
  bangPhuc: { label: "Báo Nông nghiệp & Môi trường (12/2025)", url: "https://nongnghiepmoitruong.vn/che-shan-tuyet-tag102467/" },
  gi: { label: "Tạp chí Quản lý nhà nước (09/2026)", url: "https://www.quanlynhanuoc.vn/2026/09/30/chuoi-gia-tri-che-shan-tuyet-viet-nam-theo-tiep-can-he-sinh-thai-thuc-trang-lien-ket-va-cac-diem-nghen-phat-trien/" },
  goals: { label: "Báo Nông nghiệp & Môi trường · Định hướng ngành chè 2030", url: "https://nongnghiepmoitruong.vn/thu-truong-hoang-trung-va-nhung-ky-vong-voi-nganh-che-d399153.html" },
};

export const HOME_HERO = {
  eyebrow: "Trà Hoàng Long · chè Shan Tuyết Hà Giang · từ 1995",
  title: "Trà Việt.",
  titleEm: "Một di sản sống của đất nước.",
  lead: "Chúng tôi thu mua búp Shan Tuyết cổ thụ Hà Giang, chế biến tại nhà máy Tân Lập (Tuyên Quang) theo công nghệ Nhật Bản, và cung ứng cho quán, nhà phân phối, nhà nhập khẩu và người thưởng trà.",
  note: "Trang thông tin của doanh nghiệp Trà Hoàng Long · không phải cơ quan nhà nước",
};

// Four figures that frame the country's standing. Each one is sourced.
export const HOME_FIGURES = [
  { value: "Top 5", label: "quốc gia xuất khẩu chè thế giới", source: SRC.vcci },
  { value: "> 100", label: "quốc gia và vùng lãnh thổ nhập khẩu chè Việt", source: SRC.vcci },
  { value: "136.952 t", label: "chè xuất khẩu năm 2025", source: SRC.vcciExport },
  { value: "1.629", label: "cây chè Shan Tuyết là Cây Di sản Việt Nam tại Tuyên Quang", source: SRC.heritageTq },
];

export const ORIGIN = {
  eyebrow: "Cội nguồn",
  title: "Việt Nam — một trong những cái nôi",
  titleEm: "của cây chè thế giới.",
  body: [
    "Cây chè Camellia sinensis có quê hương ở vùng biên giới Vân Nam – Assam – Myanmar – miền núi phía Bắc Việt Nam.",
    "Từ thập niên 1960, khoảng 80.000 cây chè Shan Tuyết trên 200 năm tuổi đã được xác định; đồng bào Dao, H’Mông, Tày, La Chí vẫn gìn giữ các quần thể này.",
  ],
  sources: [SRC.baolamdong, SRC.suoiGiang],
};

// Timeline — only dated, sourced milestones. Hoàng Long's own year is labelled.
export const TIMELINE = [
  { year: "Cổ xưa", title: "Quê hương của cây chè", body: "Vùng biên giới Vân Nam – Assam – Myanmar – Việt Nam được xác định là nơi khởi nguồn của Camellia sinensis.", source: SRC.baolamdong },
  { year: "Thế kỷ XVIII", title: "Trà ướp nhị sen nơi phủ Chúa", body: "Sử liệu ghi chép trà ướp nhị sen được tiến dâng phủ Chúa Trịnh và được Tuyên phi Đặng Thị Huệ đặc biệt ưa chuộng.", source: SRC.znews },
  { year: "1890", title: "Đồn điền chè đầu tiên", body: "Đồn điền chè quy mô 60 ha được lập tại Tình Cương, Cẩm Khê, Phú Thọ — vùng đất được coi là cái nôi của ngành chè.", source: SRC.phutho },
  { year: "1918", title: "Trạm nghiên cứu Phú Hộ", body: "Cơ sở nghiên cứu khoa học đầu tiên về cây chè ở Đông Dương, tiền thân của Viện Nghiên cứu Chè; nhiều nguồn gen chè còn lưu giữ đến nay có từ thời kỳ này.", source: SRC.vnbusiness },
  { year: "1960s", title: "Kiểm kê chè cổ thụ", body: "Khoảng 80.000 cây chè Shan Tuyết trên 200 năm tuổi được xác định, nhiều cây tới 300 năm.", source: SRC.suoiGiang },
  { year: "1995", title: "Nghề trà gia đình Hoàng Long", body: "Gia đình Hoàng Long bắt đầu nghề trà với nguồn búp Shan Tuyết Hà Giang.", company: true },
  { year: "2018", title: "Chỉ dẫn địa lý “Hà Giang”", body: "Chè Shan Tuyết Hà Giang được bảo hộ chỉ dẫn địa lý.", source: SRC.gi },
  { year: "2024", title: "Trà sen thành di sản quốc gia", body: "Nghề ướp trà sen Quảng An (Tây Hồ, Hà Nội) được đưa vào Danh mục di sản văn hóa phi vật thể quốc gia theo Quyết định 2316/QĐ-BVHTTDL.", source: SRC.traSenVtv },
  { year: "2025", title: "Cây chè di sản", body: "Thêm nhiều quần thể chè Shan Tuyết được công nhận Cây Di sản Việt Nam, trong đó có 12 cây tại Bằng Phúc, Thái Nguyên.", source: SRC.bangPhuc },
  { year: "2030", title: "Từ sản lượng sang giá trị", body: "Định hướng giá trị xuất khẩu 280–300 triệu USD và khoảng 11.000 ha chè hữu cơ.", source: SRC.goals },
];

export const CULTURE = [
  { no: "01", title: "Chén trà mở đầu câu chuyện", body: "Chén trà mời khách, bàn trà gia đình, trà trong lễ Tết và giỗ chạp.", source: SRC.vanHoa },
  { no: "02", title: "Trà sen Hồ Tây", body: "Nghề ướp trà sen Quảng An bằng sen bách diệp Hồ Tây là di sản văn hóa phi vật thể quốc gia.", source: SRC.traSen },
  { no: "03", title: "Shan Tuyết của vùng cao", body: "Riêng Suối Giàng còn khoảng 10.000 gốc chè cổ thụ, 400 gốc là Cây Di sản Việt Nam.", source: SRC.suoiGiang },
  { no: "04", title: "Trà trong ngoại giao", body: "Chén trà là một phần nghi thức tiếp đón trong các cuộc gặp cấp cao.", source: SRC.baolamdong },
];

export const VALUE_CHALLENGE = {
  eyebrow: "Bài toán quốc gia",
  title: "Đứng thứ năm về lượng,",
  titleEm: "chưa tương xứng về giá trị.",
  body: "Giá xuất khẩu bình quân của chè Việt Nam chỉ khoảng 65% mức thế giới, phần lớn là nguyên liệu thô. Bốn việc cần làm cùng lúc: vùng nguyên liệu có chứng nhận, chế biến hiện đại, thương hiệu gắn chỉ dẫn địa lý, và câu chuyện văn hóa đến được người mua cuối.",
  source: SRC.priceGap,
};

// One door per audience. Each door is an existing landing page.
export const AUDIENCE_DOORS = [
  { id: "nha-nuoc", kicker: "Chính quyền · xúc tiến · hiệp hội", title: "Cổng hợp tác & xúc tiến", body: "Năng lực doanh nghiệp, vùng chè, chương trình hợp tác, đề nghị làm việc.", href: "/xuc-tien", primary: true },
  { id: "nhap-khau", kicker: "Nhà nhập khẩu · mua sỉ", title: "Mẫu & báo giá xuất khẩu", body: "Bốn dòng trà chủ lực, trà rời đóng bao, giá EXW tại nhà máy. Gửi yêu cầu mẫu & báo giá.", href: "/wholesale" },
  { id: "phan-phoi", kicker: "Đại lý · nhà phân phối", title: "Mạng lưới đối tác", body: "Hai loại đơn (trà nguyên liệu / thành phẩm), thưởng bậc doanh số, chia sẻ lợi nhuận.", href: "/partners" },
  { id: "horeca", kicker: "Quán · chuỗi đồ uống · HORECA", title: "Trà nền cho quán", body: "Trà nền ổn định theo lô, công thức gợi ý, mẫu thử cho quầy pha chế.", href: "/cho-quan" },
  { id: "thuong-tra", kicker: "Người thưởng trà", title: "Cửa hàng trà", body: "Trà Shan Tuyết, bộ quà tặng và sản vật vùng cao, giao toàn quốc.", href: "/shop" },
  { id: "quoc-te", kicker: "International visitors", title: "House of Hoàng Long", body: "English · 日本語 · 中文 · Русский — export profiles and contact.", href: "/en" },
];

export const HOUSE_ROLE = {
  eyebrow: "Về chúng tôi",
  title: "Trà Hoàng Long —",
  titleEm: "doanh nghiệp đứng sau trang này.",
  body: "Thu mua búp Shan Tuyết Hà Giang từ 1995 · nhà máy Km117, Tân Lập, Bắc Quang, Tuyên Quang · phòng trà 36B Quốc lộ 2, Sóc Sơn, Hà Nội. Số liệu doanh nghiệp do Trà Hoàng Long tự công bố.",
  href: "/company",
  cta: "Hồ sơ doanh nghiệp đầy đủ",
};

export const HOME_SOURCES = Object.values(SRC);
