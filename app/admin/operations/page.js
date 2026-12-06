import { staffPageProps } from "@/lib/staff-page-session";
import OperationsScreen from "./OperationsScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/operations");
  return <OperationsScreen {...props}/>;
}
