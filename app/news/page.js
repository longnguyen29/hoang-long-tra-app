import HeritageSite from "@/components/public/HeritageSite";
import {heritageMetadata} from "@/lib/heritage-site";
export const metadata=heritageMetadata("vi","news");
export default function NewsPage(){return <HeritageSite page="news"/>}
