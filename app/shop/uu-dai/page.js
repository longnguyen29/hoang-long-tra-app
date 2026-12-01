import TeaShop from "@/components/public/TeaShop";

export const metadata = {
  title: "Ưu đãi trà | Trà Hoàng Long",
  description: "Chọn dòng trà, quy cách và số lượng ngay trên một trang. Giá và ưu đãi đủ điều kiện được tính theo danh mục Trà Hoàng Long.",
  alternates: { canonical: "https://www.hoanglongtra.com/shop/uu-dai" },
};

export default function RetailCampaignPage() {
  return <TeaShop campaign />;
}
