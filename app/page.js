export const metadata = {
  "title": "Trà pha chế, mẫu thử và báo giá sỉ | Trà Hoàng Long",
  "description": "Trà Hoàng Long: chè Shan Tuyết cổ thụ Hà Giang, chế biến tại nhà máy Tân Lập theo công nghệ Nhật Bản từ 1995. Báo giá sỉ EXW, mẫu thử cho quán, chương trình phân phối, mua lẻ giao toàn quốc. Hotline 0903 333 841.",
  "alternates": {
    "canonical": "https://www.hoanglongtra.com/",
    "languages": { vi: "https://www.hoanglongtra.com/", en: "https://www.hoanglongtra.com/en", ja: "https://www.hoanglongtra.com/ja", "zh-Hans": "https://www.hoanglongtra.com/zh", ru: "https://www.hoanglongtra.com/ru", "x-default": "https://www.hoanglongtra.com/" }
  },
  "openGraph": {
    "images": [{ "url": "/opengraph-image.jpg", "width": 1200, "height": 630, "alt": "Trà Hoàng Long — trà Shan Tuyết cổ thụ Hà Giang" }],
    "title": "Trà pha chế, mẫu thử và báo giá sỉ | Trà Hoàng Long",
    "description": "Trà Hoàng Long: chè Shan Tuyết cổ thụ Hà Giang, chế biến tại nhà máy Tân Lập theo công nghệ Nhật Bản từ 1995. Báo giá sỉ EXW, mẫu thử cho quán, chương trình phân phối, mua lẻ giao toàn quốc. Hotline 0903 333 841.",
    "url": "https://www.hoanglongtra.com/",
    "type": "website",
    "locale": "vi_VN"
  }
};

import NationalHome from "@/components/national-home/NationalHome";
import HomeLocaleGate from "@/components/national-home/HomeLocaleGate";
import IdleScreen from "@/components/IdleScreen";

export default function HomePage() {
  return (
    <>
      <HomeLocaleGate><NationalHome /></HomeLocaleGate>
      {/* Public site only — deliberately not mounted on /admin, where it would interrupt
          staff reviewing orders every thirty seconds. */}
      <IdleScreen />
    </>
  );
}
