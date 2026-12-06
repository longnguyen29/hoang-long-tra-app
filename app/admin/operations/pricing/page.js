import { staffPageProps } from "@/lib/staff-page-session";
import PricingScreen from "./PricingScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/operations/pricing");
  return <PricingScreen {...props}/>;
}
