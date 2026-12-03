import CompanyProfile from "@/components/public/CompanyProfile";

export const metadata = {
  title: "Hồ sơ doanh nghiệp & hợp tác phát triển | Trà Hoàng Long",
  description: "Nguồn cội Shan Tuyết Hà Giang, năng lực sản xuất, hồ sơ doanh nghiệp và định hướng hợp tác nâng cao giá trị trà Việt Nam.",
  alternates: { canonical: "https://www.hoanglongtra.com/company", languages: { vi: "https://www.hoanglongtra.com/company", en: "https://www.hoanglongtra.com/en/company", ja: "https://www.hoanglongtra.com/ja/company", "zh-Hans": "https://www.hoanglongtra.com/zh/company", ru: "https://www.hoanglongtra.com/ru/company", "x-default": "https://www.hoanglongtra.com/company" } },
  openGraph: {
    title: "Hồ sơ doanh nghiệp & năng lực phát triển trà Việt | Trà Hoàng Long",
    description: "Hồ sơ doanh nghiệp, nguồn nguyên liệu, năng lực sản xuất và định hướng hợp tác. Tài liệu PDF Việt/Anh.",
    url: "https://www.hoanglongtra.com/company",
    type: "website",
    locale: "vi_VN",
    alternateLocale: ["en_US"],
    images: [{ url: "https://www.hoanglongtra.com/export/core-hong-tra-shan-mat.jpeg", alt: "Hồng Trà Mật — một trong bốn dòng trà xuất khẩu chủ lực Hoàng Long" }],
  },
};

export default function CompanyPage() {
  return <CompanyProfile />;
}
