import { staffPageProps } from "@/lib/staff-page-session";
import AssistantScreen from "./AssistantScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/assistant", { managerOnly: true });
  return <AssistantScreen {...props}/>;
}
