import { staffPageProps } from "@/lib/staff-page-session";
import ControlScreen from "./ControlScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/control");
  return <ControlScreen {...props}/>;
}
