import { staffPageProps } from "@/lib/staff-page-session";
import AccountingScreen from "./AccountingScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/operations/accounting", { managerOnly: true });
  return <AccountingScreen {...props}/>;
}
