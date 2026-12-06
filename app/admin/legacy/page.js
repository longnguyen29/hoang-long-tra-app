import { staffPageProps } from "@/lib/staff-page-session";
import LegacyScreen from "./LegacyScreen";

// Old all-in-one console, kept as a fallback while every tool lives in the new workspace.
export default async function Page() {
  await staffPageProps("/admin/legacy", { managerOnly: true });
  return <LegacyScreen/>;
}
