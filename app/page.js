export const metadata = {
  "title": "Trà Việt · Văn hóa, lịch sử và vị thế quốc gia | Trà Hoàng Long",
  "description": "Trà Việt Nam qua văn hóa, lịch sử và vị thế quốc gia: Việt Nam là một trong những cái nôi của cây chè, top 5 xuất khẩu thế giới. Lối vào riêng cho cơ quan xúc tiến, nhà nhập khẩu, nhà phân phối, quán và người thưởng trà.",
  "alternates": {
    "canonical": "https://www.hoanglongtra.com/",
    "languages": { vi: "https://www.hoanglongtra.com/", en: "https://www.hoanglongtra.com/en", ja: "https://www.hoanglongtra.com/ja", "zh-Hans": "https://www.hoanglongtra.com/zh", ru: "https://www.hoanglongtra.com/ru", "x-default": "https://www.hoanglongtra.com/" }
  },
  "openGraph": {
    "title": "Trà Việt · Văn hóa, lịch sử và vị thế quốc gia | Trà Hoàng Long",
    "description": "Trà Việt Nam qua văn hóa, lịch sử và vị thế quốc gia: Việt Nam là một trong những cái nôi của cây chè, top 5 xuất khẩu thế giới. Lối vào riêng cho cơ quan xúc tiến, nhà nhập khẩu, nhà phân phối, quán và người thưởng trà.",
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
