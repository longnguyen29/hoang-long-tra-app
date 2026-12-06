import { Audiences, ClosingCall, PageHero, ProgrammeCards, SectionHead, WorkProcess } from "../sections";
import styles from "../portal.module.css";

export const metadata = { title: "Chương trình hợp tác", description: "Sáu chương trình hợp tác do Trà Hoàng Long đề xuất: liên kết vùng nguyên liệu Shan Tuyết, bảo tồn chè cổ thụ, chuyển giao công nghệ chế biến, thương hiệu vùng & OCOP, xúc tiến xuất khẩu, du lịch trà.", alternates: { canonical: "https://www.hoanglongtra.com/xuc-tien/hop-tac" } };

export default function ProgrammesPage() {
  return <main>
    <PageHero eyebrow="Đề xuất hợp tác" title="Chương trình hợp tác" image="/landing/2.jpg"
      lead="Sáu hướng hợp tác mở, mỗi hướng phân định rõ phần doanh nghiệp đóng góp và phần đề nghị phối hợp. Nội dung cụ thể, quy mô và tiến độ được thống nhất bằng văn bản với từng đơn vị."/>
    <section className={styles.band} aria-labelledby="sau-chuong-trinh">
      <SectionHead eyebrow="Sáu chương trình" title="Hoàng Long đóng góp gì · Đề nghị phối hợp gì" id="sau-chuong-trinh"/>
      <ProgrammeCards detailed/>
    </section>
    <WorkProcess/>
    <Audiences/>
    <ClosingCall/>
  </main>;
}
