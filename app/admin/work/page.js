import { staffPageProps } from "@/lib/staff-page-session";
import WorkScreen from "./WorkScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/work");
  return <WorkScreen {...props}/>;
}
