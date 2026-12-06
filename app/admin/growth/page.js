import { staffPageProps } from "@/lib/staff-page-session";
import GrowthScreen from "./GrowthScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/growth");
  return <GrowthScreen {...props}/>;
}
