import { staffPageProps } from "@/lib/staff-page-session";
import DiscoveryScreen from "./DiscoveryScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/discovery", { managerOnly: true });
  return <DiscoveryScreen {...props}/>;
}
