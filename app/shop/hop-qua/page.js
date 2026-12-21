import GiftBoxes from "@/components/public/GiftBoxes";

const title = "Hộp quà trà | Trà Hoàng Long";
const description = "Khám phá ba mẫu hộp quà trà Sen Ngọc, Hồng Sơn và Mộc Lan. Chọn cặp trà và hỏi giá theo số lượng.";
const url = "https://www.hoanglongtra.com/shop/hop-qua";

export const metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images: ["https://www.hoanglongtra.com/gifts/sen-ngoc.webp"] },
};

export default async function GiftPage({ searchParams }) {
  return <GiftBoxes initialBox={(await searchParams).box} />;
}
