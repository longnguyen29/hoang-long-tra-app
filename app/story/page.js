import HeritageSite from "@/components/public/HeritageSite";
import {heritageMetadata} from "@/lib/heritage-site";
export const metadata=heritageMetadata("vi","story");
export default function StoryPage(){return <HeritageSite page="story"/>}
