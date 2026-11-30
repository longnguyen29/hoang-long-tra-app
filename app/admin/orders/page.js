import { staffPageProps } from "@/lib/staff-page-session";
import { sampleFollowupId } from "@/lib/sample-followup";
import OrdersScreen from "./OrdersScreen";

export default async function Page({ searchParams }) {
  const props = await staffPageProps("/admin/orders");
  return <OrdersScreen {...props} followupId={sampleFollowupId((await searchParams)?.followup)}/>;
}
