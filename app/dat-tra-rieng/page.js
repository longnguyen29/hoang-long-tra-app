import CustomTeaBuilder from "@/components/public/CustomTeaBuilder";

const title = "Đặt trà theo yêu cầu | Trà Hoàng Long";
const description = "Tự thiết kế trà Shan Tuyết Hà Giang: loại trà, mức lên men, tiêu chuẩn hái, cách sấy, độ ẩm, hương ướp và quy cách đóng gói. Nhận mẫu thử và báo giá trước khi sản xuất.";
const url = "https://www.hoanglongtra.com/dat-tra-rieng";

export const metadata = {
  title,
  description,
  alternates: { canonical: url },
  // Sample page: keep out of search until it is linked from the site.
  robots: { index: false, follow: true },
  openGraph: { images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Trà Hoàng Long — trà Shan Tuyết cổ thụ Hà Giang" }],
 title, description, url, type: "website", locale: "vi_VN" },
};

export default function CustomTeaPage() {
  return <CustomTeaBuilder />;
}
