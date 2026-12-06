import { ClosingCall, Goals, PageHero, RegionIndex, SectionHead, ShanTuyet } from "../sections";
import styles from "../portal.module.css";

export const metadata = { title: "Vùng chè Việt Nam", description: "Các vùng chè trọng điểm của Việt Nam sau sắp xếp đơn vị hành chính 2025: Tuyên Quang (Hà Giang), Thái Nguyên, Lào Cai, Phú Thọ, Tây Bắc, Lạng Sơn, Nghệ An, Lâm Đồng — số liệu có nguồn.", alternates: { canonical: "https://www.hoanglongtra.com/xuc-tien/vung-che" } };

export default function RegionsPage() {
  return <main>
    <PageHero eyebrow="Bản đồ ngành chè" title="Vùng chè Việt Nam" image="/landing/1.jpg"
      lead="Cây chè trải dài từ cao nguyên đá Hà Giang tới cao nguyên Bảo Lộc. Vùng Trung du và miền núi phía Bắc giữ khoảng bốn phần năm diện tích, cũng là nơi lưu giữ những quần thể Shan Tuyết cổ thụ quý giá nhất."/>
    <section className={styles.band} aria-labelledby="danh-muc-vung">
      <SectionHead eyebrow="Tám vùng tiêu biểu" title="Bản sắc từng vùng" id="danh-muc-vung">
        <p>Tên tỉnh theo đơn vị hành chính sau sắp xếp năm 2025; tên cũ ghi kèm để thuận tiện tra cứu. Mỗi số liệu dẫn nguồn công khai — bấm vào nguồn để xem bản gốc.</p>
      </SectionHead>
      <RegionIndex/>
    </section>
    <ShanTuyet/>
    <Goals/>
    <ClosingCall/>
  </main>;
}
