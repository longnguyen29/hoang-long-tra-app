import { staffPageProps } from "@/lib/staff-page-session";
import PrivateOrdersScreen from "./PrivateOrdersScreen";

export default async function Page() {
  await staffPageProps("/admin/orders", { managerOnly: true });
  return <PrivateOrdersScreen/>;
}
