export const metadata = {
  "title": "Mẫu trà & báo giá xuất khẩu | Hoàng Long",
  "description": "Yêu cầu mẫu và báo giá Hồng Trà Mật, Hồng Trà Khói, Xanh Mộc, Trà Xanh Hoa Ngọc Lan. Trà khô rời, bao PP/PE và điều kiện EXW tại Tân Lập, Hà Giang.",
  "alternates": {
    "canonical": "https://www.hoanglongtra.com/wholesale",
    "languages": { vi: "https://www.hoanglongtra.com/wholesale", en: "https://www.hoanglongtra.com/en/wholesale", ja: "https://www.hoanglongtra.com/ja/wholesale", "zh-Hans": "https://www.hoanglongtra.com/zh/wholesale", ru: "https://www.hoanglongtra.com/ru/wholesale", "x-default": "https://www.hoanglongtra.com/wholesale" }
  },
  "openGraph": {
    "title": "Mẫu trà & báo giá xuất khẩu | Hoàng Long",
    "description": "Yêu cầu mẫu và báo giá Hồng Trà Mật, Hồng Trà Khói, Xanh Mộc, Trà Xanh Hoa Ngọc Lan. Trà khô rời, bao PP/PE và điều kiện EXW tại Tân Lập, Hà Giang.",
    "url": "https://www.hoanglongtra.com/wholesale",
    "type": "website",
    "locale": "vi_VN"
  }
};

import Link from 'next/link';
import TradeDesk from "@/components/public/TradeDesk";
export default function WholesalePage() { return <><TradeDesk/><nav aria-label="Hướng dẫn mua trà sỉ" style={{maxWidth:1080,margin:"0 auto",padding:"24px 20px"}}><Link href="/kien-thuc/mua-tra-nguyen-lieu-so-luong-lon">Hướng dẫn mua trà nguyên liệu số lượng lớn</Link></nav></>; }
