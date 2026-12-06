import { staffPageProps } from "@/lib/staff-page-session";
import ExpensesScreen from "./ExpensesScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/operations/expenses");
  return <ExpensesScreen {...props}/>;
}
