import ProcedureDesk from "@/components/staff/ProcedureDesk";
import { staffPageProps } from "@/lib/staff-page-session";

export default async function ProcedurePage({ params }) {
  await staffPageProps("/admin/procedures");
  const { id } = await params;
  return <ProcedureDesk runId={id}/>;
}
