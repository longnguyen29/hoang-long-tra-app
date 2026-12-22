import TeaShop from "@/components/public/TeaShop";
import GiftBoxes from "@/components/public/GiftBoxes";

const title = "Hộp quà trà | Trà Hoàng Long";
const description = "Khám phá bốn mẫu hộp quà trà Đồng Hồng, Vân Gỗ, Vân Mây và Huyền Kim. Mỗi hộp Tiêu chuẩn hoặc Premium gồm trà và 1 túi xách đi kèm.";
const url = "https://www.hoanglongtra.com/shop/hop-qua";

export const metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images: ["https://www.hoanglongtra.com/gifts/dong-hong.webp"] },
};

export default async function GiftPage({ searchParams }) {
  const { box, tier, qty } = await searchParams;
  return <TeaShop mode="gifts">
    <GiftBoxes initialBox={box} initialTier={tier} initialQuantity={Number(qty)} />
  </TeaShop>;
}
