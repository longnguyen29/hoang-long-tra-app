// Content for /xuc-tien — the trade-promotion & public-relations portal.
// Audience: provincial/commune authorities, ministries, trade-promotion agencies,
// associations, investors, embassies and research institutes.
//
// Rules (same as lib/tea-industry-news.js):
//  - Every national/provincial figure carries its public source and date.
//  - Hoàng Long figures are company-declared and labelled as such.
//  - Never claim programmes, awards, MOUs or endorsements that do not exist.
//    Programmes below are cooperation *offers* ("đề xuất hợp tác"), not results.

import { EVENT_CONTACT } from "./event-contact.js";
import { PACK_DOCUMENTS } from "./institutional-pack.js";
import { PROFILE_LEGAL } from "./company-profile.js";

export const PORTAL_REVIEWED = "2026-12-06";
export const PORTAL_BASE = "/xuc-tien";

export const PORTAL_NAV = [
  { href: "/xuc-tien", label: "Tổng quan" },
  { href: "/xuc-tien/vung-che", label: "Vùng chè Việt Nam" },
  { href: "/xuc-tien/hop-tac", label: "Chương trình hợp tác" },
  { href: "/xuc-tien/nang-luc", label: "Năng lực doanh nghiệp" },
  { href: "/xuc-tien/tu-lieu", label: "Số liệu & tư liệu" },
  { href: "/xuc-tien/lien-he", label: "Đề nghị làm việc" },
];

// ── National figures (sourced) ─────────────────────────────────────────────
export const NATIONAL_FIGURES = [
  {
    value: "136.952", unit: "tấn chè xuất khẩu năm 2025",
    detail: "Kim ngạch gần 238 triệu USD; lượng giảm 7,07%, giá trị gần như giữ nguyên so với 2024.",
    source: "VCCI · Thương hiệu & Công luận (2026)", url: "https://www.vcci.com.vn/tin-tuc/xuat-khau-che-nang-cao-nang-luc-canh-tranh-tu-chien-luoc-dai-han",
  },
  {
    value: "1,154", unit: "triệu tấn chè búp tươi (2024)",
    detail: "Sản lượng tăng từ khoảng 570 nghìn tấn năm 2005 nhờ giống mới và cải tiến canh tác.",
    source: "Thương hiệu & Công luận, dẫn số liệu ngành", url: "https://thuonghieucongluan.com.vn/xuat-khau-che-nang-chuan-chat-luong-kien-tao-gia-tri-a306966.html",
  },
  {
    value: "121,9", unit: "nghìn ha chè cả nước (2024)",
    detail: "Diện tích đạt đỉnh 133,6 nghìn ha năm 2015, sau đó thu hẹp do áp lực lợi nhuận và chuyển đổi cây trồng.",
    source: "Thương hiệu & Công luận, dẫn số liệu ngành", url: "https://thuonghieucongluan.com.vn/xuat-khau-che-nang-chuan-chat-luong-kien-tao-gia-tri-a306966.html",
  },
  {
    value: "15,6", unit: "nghìn tấn xuất khẩu tháng 10/2026",
    detail: "Trị giá 29,7 triệu USD; tăng 19,3% về lượng và 30,4% về trị giá so với cùng kỳ 2025.",
    source: "Viện Nghiên cứu Chiến lược, Chính sách Công Thương", url: "https://vioit.moit.gov.vn/vn/tin-dia-phuong/xuat-khau-che-10-thang-nam-2026-7457.4175.html",
  },
];

export const NATIONAL_GOALS = {
  title: "Định hướng ngành chè đến năm 2030",
  items: [
    { label: "Diện tích ổn định", value: "120–125 nghìn ha", note: "Trung du miền núi phía Bắc khoảng 98–100 nghìn ha." },
    { label: "Chè hữu cơ", value: "≈ 11.000 ha", note: "Sản lượng khoảng 70.000 tấn, tập trung tại Hà Giang, Lào Cai, Yên Bái, Thái Nguyên." },
    { label: "Giá trị xuất khẩu", value: "280–300 triệu USD", note: "Theo Đề án phát triển cây công nghiệp chủ lực đến năm 2030." },
  ],
  sources: [
    { label: "Báo Nông nghiệp & Môi trường", url: "https://nongnghiepmoitruong.vn/thu-truong-hoang-trung-va-nhung-ky-vong-voi-nganh-che-d399153.html" },
    { label: "Tạp chí Kinh tế Công Thương", url: "https://kinhte.congthuong.vn/apicenter@/print_article&i=376566" },
    { label: "Báo Lào Cai", url: "https://baolaocai.vn/xuat-khau-sut-giam-che-viet-chinh-phuc-thi-truong-noi-dia-post879694.html" },
  ],
};

export const VALUE_GAP = {
  title: "Bài toán của trà Việt: từ sản lượng sang giá trị",
  body: "Việt Nam nằm trong nhóm quốc gia sản xuất và xuất khẩu chè lớn, nhưng giá xuất khẩu bình quân năm 2025 chỉ khoảng 1.700 USD/tấn và phần lớn vẫn là chè nguyên liệu. Nâng giá trị đòi hỏi đồng thời: vùng nguyên liệu có mã số và chứng nhận, công nghệ chế biến hiện đại, thương hiệu gắn chỉ dẫn địa lý, và kênh thương mại trực tiếp tới người mua cuối.",
  points: [
    ["Vùng nguyên liệu", "Mã số vùng trồng, chứng nhận VietGAP/hữu cơ, bảo tồn nguồn gen chè cổ thụ."],
    ["Chế biến", "Đổi mới thiết bị, chuẩn hóa quy trình theo lô, truy xuất nguồn gốc."],
    ["Thương hiệu", "Khai thác chỉ dẫn địa lý, OCOP và câu chuyện văn hóa vùng chè."],
    ["Thị trường", "Đa dạng hóa thị trường, tận dụng ưu đãi FTA, phát triển tiêu dùng nội địa cao cấp."],
  ],
  source: { label: "Báo Nông nghiệp & Môi trường — giá xuất khẩu bình quân 10 tháng 2025: 1.725 USD/tấn", url: "https://nongnghiepmoitruong.vn/xuat-khau-che-10-thang-giam-ca-ve-luong-va-gia-tri-d784753.html" },
};

// ── Regions (post-2025 provincial arrangement; former names in brackets) ────
export const TEA_REGIONS = [
  {
    id: "tuyen-quang", province: "Tuyên Quang", former: "gồm Hà Giang cũ", zone: "Trung du & miền núi phía Bắc",
    signature: "Shan Tuyết cổ thụ · Chỉ dẫn địa lý “Hà Giang”",
    figure: "> 27.500 ha", figureNote: "diện tích chè lớn nhất cả nước sau hợp nhất; > 19.000 ha Shan Tuyết, > 7.000 ha Shan Tuyết cổ thụ, 1.629 Cây Di sản Việt Nam",
    source: "TTXVN · Báo Mới (05/2026)", url: "https://baomoi.com/khoa-hoc-dong-hanh-cung-sinh-ke-vung-che-di-san-c55142398.epi",
    home: true,
  },
  {
    id: "thai-nguyen", province: "Thái Nguyên", former: "gồm Bắc Kạn cũ", zone: "Trung du & miền núi phía Bắc",
    signature: "Chè xanh Tân Cương · “Đệ nhất danh trà”",
    figure: "> 22.000 ha", figureNote: "sản lượng búp tươi > 265.000 tấn/năm; giá trị sản phẩm chè ước 14,8 nghìn tỷ đồng (2025)",
    source: "Tạp chí Công Thương", url: "https://tapchicongthuong.vn/thai-nguyen--tu--de-nhat-danh-tra--den-khat-vong-vuon-tam-the-gioi-549871.htm",
  },
  {
    id: "lao-cai", province: "Lào Cai", former: "gồm Yên Bái cũ", zone: "Trung du & miền núi phía Bắc",
    signature: "Shan Tuyết Suối Giàng · chè hữu cơ",
    figure: "16.082 ha", figureNote: "sản lượng búp tươi ước 128.970 tấn (2025); > 2.419 ha chè hữu cơ",
    source: "Báo Lào Cai", url: "https://baolaocai.vn/lao-cai-nam-2025-gia-tri-san-xuat-tu-che-bup-tuoi-dat-tren-960-ty-dong-post889616.html",
  },
  {
    id: "phu-tho", province: "Phú Thọ", former: "gồm Vĩnh Phúc, Hòa Bình cũ", zone: "Trung du & miền núi phía Bắc",
    signature: "Chè đen, chè xanh công nghiệp · trung tâm chế biến xuất khẩu",
    figure: "Vùng chè trọng điểm", figureNote: "một trong các trung tâm sản xuất lớn của cả nước",
    source: "Thương hiệu & Công luận", url: "https://thuonghieucongluan.com.vn/xuat-khau-che-nang-chuan-chat-luong-kien-tao-gia-tri-a306966.html",
  },
  {
    id: "son-la", province: "Sơn La · Lai Châu · Điện Biên", former: "", zone: "Tây Bắc",
    signature: "Shan Tuyết Tà Xùa, Suối Tọ · chè cổ thụ Tủa Chùa (chỉ dẫn địa lý)",
    figure: "Vùng chè đặc sản", figureNote: "quần thể chè cổ thụ vùng núi cao, gắn du lịch cộng đồng",
    source: "Báo Nông nghiệp & Môi trường", url: "https://nongnghiepmoitruong.vn/che-shan-tuyet-tag102467/",
  },
  {
    id: "lang-son", province: "Lạng Sơn", former: "", zone: "Đông Bắc",
    signature: "Shan Tuyết Mẫu Sơn",
    figure: "Hướng tới xuất khẩu", figureNote: "đang hoàn thiện chuỗi giá trị và thương hiệu",
    source: "Báo Nông nghiệp & Môi trường", url: "https://nongnghiepmoitruong.vn/che-shan-tuyet-tag102467/",
  },
  {
    id: "nghe-an", province: "Nghệ An", former: "", zone: "Bắc Trung Bộ",
    signature: "Chè công nghiệp Thanh Chương, Anh Sơn",
    figure: "10–12 nghìn ha", figureNote: "quy mô định hướng của vùng Bắc Trung Bộ đến 2030",
    source: "Báo Nông nghiệp & Môi trường", url: "https://nongnghiepmoitruong.vn/thu-truong-hoang-trung-va-nhung-ky-vong-voi-nganh-che-d399153.html",
  },
  {
    id: "lam-dong", province: "Lâm Đồng", former: "gồm Đắk Nông, Bình Thuận cũ", zone: "Tây Nguyên",
    signature: "Chè Bảo Lộc · ô long cao nguyên",
    figure: "8–10 nghìn ha", figureNote: "quy mô định hướng của vùng Tây Nguyên đến 2030",
    source: "Báo Nông nghiệp & Môi trường", url: "https://nongnghiepmoitruong.vn/thu-truong-hoang-trung-va-nhung-ky-vong-voi-nganh-che-d399153.html",
  },
];

export const SHAN_TUYET = {
  title: "Shan Tuyết — tài nguyên di sản của vùng cao Việt Nam",
  body: "Chè Shan Tuyết sinh trưởng trên các đỉnh núi cao mây phủ quanh năm, gắn với đời sống và tri thức của đồng bào Dao, H’Mông, Tày, La Chí qua nhiều thế hệ. Đây vừa là nguồn gen quý, vừa là nền tảng cho sản phẩm đặc sản, du lịch cộng đồng và sinh kế bền vững vùng biên.",
  facts: [
    ["2018", "Chỉ dẫn địa lý “Hà Giang” cho chè Shan Tuyết", "Cục Sở hữu trí tuệ", "https://www.quanlynhanuoc.vn/2026/09/30/chuoi-gia-tri-che-shan-tuyet-viet-nam-theo-tiep-can-he-sinh-thai-thuc-trang-lien-ket-va-cac-diem-nghen-phat-trien/"],
    ["1.629", "cây chè Shan Tuyết được công nhận Cây Di sản Việt Nam tại Tuyên Quang", "TTXVN (05/2026)", "https://baomoi.com/khoa-hoc-dong-hanh-cung-sinh-ke-vung-che-di-san-c55142398.epi"],
    ["≈ 20.000 ha", "chè Shan rừng trên cả nước, nhiều vùng cổ thụ hàng trăm năm", "Tạp chí Kinh tế Công Thương", "https://kinhte.congthuong.vn/apicenter@/print_article&i=376566"],
  ],
};

// ── Cooperation programmes (offers, not results) ───────────────────────────
export const AUDIENCES = [
  { id: "chinh-quyen", title: "Chính quyền địa phương", body: "UBND tỉnh, xã; Sở Nông nghiệp & Môi trường, Sở Công Thương, Sở Văn hóa – Thể thao & Du lịch." },
  { id: "xuc-tien", title: "Cơ quan xúc tiến & hiệp hội", body: "Trung tâm xúc tiến thương mại – đầu tư, Cục Xúc tiến thương mại, Hiệp hội Chè Việt Nam, VCCI." },
  { id: "doanh-nghiep", title: "Doanh nghiệp & nhà đầu tư", body: "Nhà phân phối, chuỗi đồ uống, nhà nhập khẩu, quỹ đầu tư nông nghiệp và chế biến." },
  { id: "quoc-te", title: "Đối tác quốc tế", body: "Thương vụ, đại sứ quán, tổ chức phát triển, nhà mua hàng và hội chợ quốc tế." },
  { id: "khoa-hoc", title: "Viện, trường & nhà khoa học", body: "Nghiên cứu giống, canh tác hữu cơ, công nghệ chế biến, kiểm nghiệm và đào tạo." },
];

export const PROGRAMMES = [
  {
    no: "01", id: "vung-nguyen-lieu", title: "Liên kết vùng nguyên liệu Shan Tuyết",
    lead: "Doanh nghiệp làm đầu mối thu mua, chế biến; hợp tác xã và nông hộ giữ vai trò sản xuất.",
    for: ["Chính quyền xã, tỉnh", "Hợp tác xã", "Nông hộ"],
    we: ["Bao tiêu theo tiêu chuẩn búp và mùa vụ đã thỏa thuận", "Hướng dẫn kỹ thuật hái, bảo quản búp tươi", "Ghi nhận nguồn gốc theo lô tới từng vùng thu mua"],
    partner: ["Hỗ trợ quy hoạch, mã số vùng trồng", "Kết nối hợp tác xã và tổ hợp tác", "Lồng ghép chương trình nông thôn mới, giảm nghèo"],
  },
  {
    no: "02", id: "bao-ton", title: "Bảo tồn chè cổ thụ gắn với sinh kế",
    lead: "Giữ cây di sản bằng cách để cây di sản nuôi sống người giữ cây.",
    for: ["Sở Nông nghiệp & Môi trường", "Ban quản lý rừng", "Tổ chức phát triển"],
    we: ["Dòng sản phẩm riêng cho búp cổ thụ, giá thu mua tương xứng", "Truyền thông giá trị di sản trên kênh thương mại", "Tham gia hội thảo, khảo sát nguồn gen"],
    partner: ["Danh mục cây và vùng cần bảo tồn", "Cơ chế chia sẻ lợi ích với cộng đồng", "Hỗ trợ nghiên cứu, ghi danh Cây Di sản"],
  },
  {
    no: "03", id: "che-bien", title: "Chuyển giao công nghệ chế biến",
    lead: "Đưa kinh nghiệm chế biến theo công nghệ Nhật Bản tới các cơ sở trong vùng.",
    for: ["Cơ sở chế biến", "Hợp tác xã", "Viện, trường"],
    we: ["Tham quan, thực hành tại nhà máy Tân Lập", "Chia sẻ quy trình kiểm soát lô và vệ sinh", "Thử nghiệm sản phẩm mới theo nhu cầu thị trường"],
    partner: ["Chương trình khuyến công, khuyến nông", "Đào tạo nghề cho lao động địa phương", "Đề tài khoa học ứng dụng"],
  },
  {
    no: "04", id: "thuong-hieu", title: "Thương hiệu vùng & OCOP",
    lead: "Sản phẩm mang tên vùng phải đứng được trên kệ hàng và trong hồ sơ nhập khẩu.",
    for: ["Sở Công Thương", "Văn phòng điều phối nông thôn mới", "Chủ thể OCOP"],
    we: ["Thiết kế bao bì, hồ sơ sản phẩm chuẩn thương mại", "Đưa sản phẩm vùng vào danh mục phân phối", "Kể câu chuyện vùng chè bằng nhiều ngôn ngữ"],
    partner: ["Hướng dẫn sử dụng chỉ dẫn địa lý, nhãn hiệu tập thể", "Đánh giá, phân hạng OCOP", "Gian hàng tại hội chợ, sự kiện"],
  },
  {
    no: "05", id: "xuat-khau", title: "Xúc tiến thương mại & xuất khẩu",
    lead: "Đi cùng đoàn xúc tiến với mẫu thật, hồ sơ thật và năng lực giao hàng thật.",
    for: ["Cơ quan xúc tiến", "Thương vụ, đại sứ quán", "Nhà nhập khẩu"],
    we: ["Bộ mẫu, hồ sơ năng lực và báo giá đa ngôn ngữ (Việt, Anh, Nhật, Trung, Nga)", "Trình diễn pha trà, thử nếm tại hội chợ", "Tiếp đón đoàn mua hàng tại nhà máy và phòng trà"],
    partner: ["Kết nối nhà mua hàng, hội chợ quốc tế", "Thông tin thị trường, quy định nhập khẩu", "Hỗ trợ chi phí xúc tiến theo chương trình"],
  },
  {
    no: "06", id: "du-lich", title: "Du lịch trà & văn hóa",
    lead: "Biến đồi chè, nhà máy và bàn trà thành điểm đến có câu chuyện.",
    for: ["Sở Văn hóa – Thể thao & Du lịch", "Doanh nghiệp lữ hành", "Cộng đồng"],
    we: ["Trải nghiệm thưởng trà tại phòng trà Sóc Sơn", "Tham quan nhà máy, giới thiệu quy trình", "Sản phẩm quà tặng mang bản sắc vùng"],
    partner: ["Tuyến, điểm du lịch nông nghiệp", "Lễ hội trà, sự kiện văn hóa", "Quảng bá điểm đến"],
  },
];

export const WORK_PROCESS = [
  ["Gửi đề nghị", "Đơn vị gửi nội dung, thành phần và thời gian dự kiến qua biểu mẫu hoặc điện thoại."],
  ["Trao đổi sơ bộ", "Hoàng Long phản hồi, đề xuất phạm vi và tài liệu cần chuẩn bị."],
  ["Làm việc trực tiếp", "Tiếp đón tại văn phòng Sóc Sơn, nhà máy Tân Lập hoặc tại địa phương."],
  ["Văn bản hợp tác", "Thống nhất nội dung, trách nhiệm, tiến độ; ký biên bản ghi nhớ hoặc hợp đồng."],
];

// ── Company capability (company-declared) ───────────────────────────────────
export const COMPANY = {
  name: "Trà Hoàng Long",
  english: "House of Hoang Long",
  since: "1995",
  tagline: "Trà Cổ Hà Giang – Công Nghệ Nhật Bản",
  slogan: "Biến những điều bình thường nhỏ bé, thành những điều phi thường lớn lao.",
  facts: [
    { value: "1995", label: "Nền tảng nghề trà gia đình" },
    { value: "50–100", label: "tấn/tháng · năng lực tham chiếu do doanh nghiệp công bố" },
    { value: "4", label: "dòng trà xuất khẩu chủ lực" },
    { value: "5", label: "ngôn ngữ hồ sơ: Việt, Anh, Nhật, Trung, Nga" },
  ],
  sites: [
    { title: "Nhà máy chế biến", place: "Km117, Tân Lập, Tuyên Quang (Bắc Quang, Hà Giang cũ)", body: "Chế biến theo công nghệ Nhật Bản; điểm giao hàng EXW cho đơn lô lớn." },
    { title: "Văn phòng giao dịch, kho & phòng trà", place: EVENT_CONTACT.address, body: "Tiếp khách, thử nếm, lưu kho và điều phối giao hàng toàn quốc." },
    { title: "Vùng nguyên liệu", place: "Hoàng Su Phì và vùng Shan Tuyết Hà Giang", body: "Nguồn búp Shan Tuyết vùng cao; nguồn và niên vụ xác nhận theo từng lô." },
  ],
  lines: [
    { title: "Hồng Trà Mật", body: "Hồng trà Shan · mật ong, caramel · vị êm", image: "/export/core-hong-tra-shan-mat.jpeg" },
    { title: "Hồng Trà Khói", body: "Hồng trà Shan · khói, gỗ, đậu đen · đậm vị", image: "/export/core-hong-tra-shan-khoi.jpeg" },
    { title: "Xanh Mộc", body: "Lục trà Shan · thanh mát, không gắt", image: "/export/core-luc-tra-shan-moc.jpeg" },
    { title: "Hoa Ngọc Lan", body: "Trà xanh ướp hoa ngọc lan", image: "/export/core-luc-tra-ngoc-lan.jpeg" },
  ],
  channels: [
    ["Bán sỉ trong nước", "Quán đồ uống, chuỗi, học viện pha chế và nhà phân phối."],
    ["Xuất khẩu", "Trà rời đóng bao 20–35 kg, giao EXW; mẫu và hồ sơ theo thị trường."],
    ["Bán lẻ & quà tặng", "Dòng Reserve, hộp quà doanh nghiệp, cửa hàng trực tuyến."],
    ["Đối tác giới thiệu", "Mạng lưới đối tác hưởng hoa hồng theo doanh thu đã thu."],
  ],
  legal: PROFILE_LEGAL,
};

export const DOCUMENTS = [
  { title: "Hồ sơ năng lực doanh nghiệp", lang: "Tiếng Việt", href: PACK_DOCUMENTS.vi.profile },
  { title: "Corporate profile", lang: "English", href: PACK_DOCUMENTS.en.profile },
  { title: "Đề xuất hợp tác", lang: "Tiếng Việt", href: PACK_DOCUMENTS.vi.brief },
  { title: "Cooperation brief", lang: "English", href: PACK_DOCUMENTS.en.brief },
  { title: "Phụ lục sản phẩm", lang: "Tiếng Việt", href: PACK_DOCUMENTS.vi.appendix },
  { title: "Product annex", lang: "English", href: PACK_DOCUMENTS.en.appendix },
  { title: "Hồ sơ & danh mục trà", lang: "Tiếng Việt", href: "/downloads/hoang-long-profile-catalog-vi.pdf" },
  { title: "Export brief", lang: "English · 日本語 · 中文 · Русский", href: "/downloads/hoang-long-export-brief-en.pdf" },
];

export const CONTACT = {
  ...EVENT_CONTACT,
  hours: "Thứ Hai – Thứ Bảy · 8:00–17:30",
};

export { REQUEST_TOPICS, REQUEST_ORG_TYPES, packCooperationNote } from "./trade-promotion-request.js";
