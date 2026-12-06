import { staffPageProps } from "@/lib/staff-page-session";
import RecipesScreen from "./RecipesScreen";

export default async function Page({ searchParams }) {
  const props = await staffPageProps("/admin/recipes");
  return <RecipesScreen {...props} view={(await searchParams)?.view === "lab" ? "lab" : "radar"}/>;
}
