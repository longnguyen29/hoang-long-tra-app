import { staffPageProps } from "@/lib/staff-page-session";
import TeamAccessScreen from "./TeamAccessScreen";

export default async function Page() {
  await staffPageProps("/admin/team-access"); // admin only (see canOpenStaffPage)
  return <TeamAccessScreen/>;
}
