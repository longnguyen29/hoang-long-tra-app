import GiftBoxes from "@/components/public/GiftBoxes";

const title = "Hộp quà trà | Trà Hoàng Long";
const description = "Khám phá bốn mẫu hộp quà trà Đồng Hồng, Vân Gỗ, Vân Mây và Huyền Kim. Chọn hộp, phối trà và xem giá dự kiến cả hộp và trà theo số lượng.";
const url = "https://www.hoanglongtra.com/shop/hop-qua";

export const metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images: ["https://www.hoanglongtra.com/gifts/dong-hong.webp"] },
};

export default async function GiftPage({ searchParams }) {
  const { box, tea, qty } = await searchParams;
  return <GiftBoxes initialBox={box} initialTea={tea} initialQuantity={Number(qty)} />;
}
