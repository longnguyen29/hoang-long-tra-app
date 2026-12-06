import { staffPageProps } from "@/lib/staff-page-session";
import BudgetScreen from "./BudgetScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/operations/budget");
  return <BudgetScreen {...props}/>;
}
