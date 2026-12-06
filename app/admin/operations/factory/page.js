import { staffPageProps } from "@/lib/staff-page-session";
import FactoryScreen from "./FactoryScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/operations/factory");
  return <FactoryScreen {...props}/>;
}
