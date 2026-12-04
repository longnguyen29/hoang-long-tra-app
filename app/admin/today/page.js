import { staffPageProps } from "@/lib/staff-page-session";
import TodayDesk from "@/components/staff/TodayDesk";

export const metadata = { title: "Việc cần làm — Hoàng Long" };

// Same access rule as the dashboard: this view crosses every module.
export default async function Page() {
  await staffPageProps("/admin");
  return <TodayDesk />;
}
