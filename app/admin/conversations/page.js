import { redirect } from "next/navigation";
import { staffPageProps } from "@/lib/staff-page-session";
import Conversations from "./Conversations";

export default async function Page() {
  const { role, userId } = await staffPageProps("/admin/conversations", { managerOnly: true });
  if (role !== "admin") redirect("/admin/work");
  return <Conversations key={userId} userId={userId}/>;
}
