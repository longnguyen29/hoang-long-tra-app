import HeritageSite from "@/components/public/HeritageSite";
import {heritageMetadata} from "@/lib/heritage-site";
export const metadata=heritageMetadata("vi","export");
export default function ExportPage(){return <HeritageSite page="export"/>}
