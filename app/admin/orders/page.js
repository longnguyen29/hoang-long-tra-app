import { staffPageProps } from "@/lib/staff-page-session";
import OrdersScreen from "./OrdersScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/orders");
  return <OrdersScreen {...props}/>;
}
