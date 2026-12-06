import { staffPageProps } from "@/lib/staff-page-session";
import ProductDevelopmentScreen from "./ProductDevelopmentScreen";

export default async function Page() {
  const props = await staffPageProps("/admin/product-development", { managerOnly: true });
  return <ProductDevelopmentScreen {...props}/>;
}
