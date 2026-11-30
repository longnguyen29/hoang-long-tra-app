import { staffPageProps } from "@/lib/staff-page-session";
import DashboardScreen from "./DashboardScreen";

export default async function Page() {
  const props = await staffPageProps("/admin");
  return <DashboardScreen {...props}/>;
}
