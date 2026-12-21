export const metadata = {
  title: "Nhà làm trà Hoàng Long | Shan Tuyết Hà Giang từ năm 1995",
  description: "Trà Hoàng Long tiếp nối nghề trà từ năm 1995, lấy Shan Tuyết Hà Giang làm nguồn cội, phát triển sản xuất, chất lượng và hợp tác thương mại trong nước, quốc tế.",
  alternates: { canonical: "https://www.hoanglongtra.com/thuong-hieu" },
  openGraph: { images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Trà Hoàng Long — trà Shan Tuyết cổ thụ Hà Giang" }],
 title: "Nhà làm trà Hoàng Long", url: "https://www.hoanglongtra.com/thuong-hieu", type: "website", locale: "vi_VN" },
};

import HouseHome from "@/components/home-editorial/page";

// The former homepage: the house brand story, products and supply process.
export default function BrandPage() {
  return <HouseHome />;
}
