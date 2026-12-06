import ProcedureDesk from "@/components/staff/ProcedureDesk";
import { staffPageProps } from "@/lib/staff-page-session";

export default async function ProceduresPage() {
  await staffPageProps("/admin/procedures");
  return <ProcedureDesk/>;
}
