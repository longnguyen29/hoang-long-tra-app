export const metadata = {
  "title": "Trà Hoàng Long | Shan Tuyết Hà Giang · Nâng tầm trà Việt Nam",
  "description": "Trà Hoàng Long tiếp nối nghề trà từ năm 1995, lấy Shan Tuyết Hà Giang làm nguồn cội, phát triển sản xuất, chất lượng và hợp tác thương mại trong nước, quốc tế.",
  "alternates": {
    "canonical": "https://www.hoanglongtra.com/",
    "languages": { vi: "https://www.hoanglongtra.com/", en: "https://www.hoanglongtra.com/en", ja: "https://www.hoanglongtra.com/ja", "zh-Hans": "https://www.hoanglongtra.com/zh", ru: "https://www.hoanglongtra.com/ru", "x-default": "https://www.hoanglongtra.com/" }
  },
  "openGraph": {
    "title": "Trà Hoàng Long | Shan Tuyết Hà Giang · Nâng tầm trà Việt Nam",
    "description": "Trà Hoàng Long tiếp nối nghề trà từ năm 1995, lấy Shan Tuyết Hà Giang làm nguồn cội, phát triển sản xuất, chất lượng và hợp tác thương mại trong nước, quốc tế.",
    "url": "https://www.hoanglongtra.com/",
    "type": "website",
    "locale": "vi_VN"
  }
};

import HouseHome from "@/components/home-editorial/page";
import IdleScreen from "@/components/IdleScreen";

export default function HomePage() {
  return (
    <>
      <HouseHome />
      {/* Public site only — deliberately not mounted on /admin, where it would interrupt
          staff reviewing orders every thirty seconds. */}
      <IdleScreen />
    </>
  );
}
