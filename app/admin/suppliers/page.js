import { staffPageProps } from "@/lib/staff-page-session";
import SuppliersScreen from "./SuppliersScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/suppliers", { managerOnly: true });
  return <SuppliersScreen {...props}/>;
}
