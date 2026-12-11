import GiftShop from "@/components/public/GiftShop";

const title = "Hộp quà trà Shan Tuyết Hà Giang | Trà Hoàng Long";
const description = "Hộp quà đóng sẵn với hũ trà Shan Tuyết bên trong. Kèm lời chúc, giao tận tay người nhận, phiếu giao không ghi giá. Báo giá số lượng và hóa đơn VAT cho cơ quan, doanh nghiệp.";

export const metadata = {
  title, description,
  alternates: { canonical: "https://www.hoanglongtra.com/qua-tang" },
  openGraph: { title, description, url: "https://www.hoanglongtra.com/qua-tang", type: "website", locale: "vi_VN" },
};

export default function GiftPage() { return <GiftShop />; }
