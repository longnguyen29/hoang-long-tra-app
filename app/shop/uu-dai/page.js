import TeaShop from "@/components/public/TeaShop";

export const metadata = {
  title: "Ưu đãi trà | Trà Hoàng Long",
  description: "Chọn trà Hoàng Long theo hương vị, quy cách và bộ trà. Ưu đãi đủ điều kiện được tính tự động trong giỏ hàng.",
  alternates: { canonical: "https://www.hoanglongtra.com/shop/uu-dai" },
};

export default function RetailCampaignPage() {
  return <TeaShop campaign />;
}
