import { staffPageProps } from "@/lib/staff-page-session";
import HouseScreen from "./HouseScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/house");
  return <HouseScreen {...props}/>;
}
