import PublicSiteHeader from "@/components/public/PublicSiteHeader";
import { IndustryNews, InformationCentre } from "@/components/public/InstitutionalEditorial";
export const metadata={
title:"Bản tin ngành trà Việt Nam | Trà Hoàng Long",
description:"Tin tuyển chọn và nguồn tham khảo về Shan Tuyết, bảo tồn vùng nguyên liệu, xuất khẩu chè Việt Nam và phát triển ngành trà quốc tế.",
alternates:{canonical:"https://www.hoanglongtra.com/news"}
};
export default function NewsPage(){return <><PublicSiteHeader/><main><IndustryNews full/><InformationCentre/></main></>}
