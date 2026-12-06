import { staffPageProps } from "@/lib/staff-page-session";
import KnowledgeScreen from "./KnowledgeScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/knowledge");
  return <KnowledgeScreen {...props}/>;
}
