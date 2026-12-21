import { staffPageProps } from "@/lib/staff-page-session";
import DebtsScreen from "./DebtsScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/operations/debts");
  return <DebtsScreen {...props}/>;
}
