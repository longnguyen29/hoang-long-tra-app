import HeritageSite from "@/components/public/HeritageSite";
import {heritageMetadata} from "@/lib/heritage-site";
import IdleScreen from "@/components/IdleScreen";
const meta=heritageMetadata("vi");
export const metadata={...meta,alternates:{...meta.alternates,languages:{...meta.alternates.languages,ja:"https://www.hoanglongtra.com/ja","zh-Hans":"https://www.hoanglongtra.com/zh",ru:"https://www.hoanglongtra.com/ru"}}};
export default function HomePage(){return <><HeritageSite/><IdleScreen/></>}
