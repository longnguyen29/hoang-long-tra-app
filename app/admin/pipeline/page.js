import { staffPageProps } from "@/lib/staff-page-session";
import PipelineScreen from "./PipelineScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/pipeline");
  return <PipelineScreen {...props}/>;
}
