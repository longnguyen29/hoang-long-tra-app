import { staffPageProps } from "@/lib/staff-page-session";
import CustomerMemoryScreen from "./CustomerMemoryScreen";

export default async function Page() {
  await staffPageProps("/admin/customer-memory", { managerOnly: true });
  return <CustomerMemoryScreen/>;
}
