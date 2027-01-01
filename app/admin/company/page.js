import { staffPageProps } from "@/lib/staff-page-session";
import CompanyScreen from "./CompanyScreen";

export const metadata = { title: "Sổ công ty | Hoàng Long", robots: { index: false, follow: false } };

export default async function Page() {
  const props = await staffPageProps("/admin/company", { managerOnly: true });
  return <CompanyScreen {...props}/>;
}
