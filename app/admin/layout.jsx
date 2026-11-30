import { canReviewTastings } from "@/lib/tea-tasting";
import StaffShell from "@/components/staff/StaffShell";
import { partnerNetworkEnabled } from "@/lib/partner-network-server";
import { staffPageSession } from "@/lib/staff-page-session";
import { workspaceModules } from "@/lib/staff-workspace";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }) {
  const { user, staff } = await staffPageSession();

  return <StaffShell
    tastingUserId={staff ? user.id : null}
    tastingReviewer={canReviewTastings(staff)}
    partnerNetworkEnabled={partnerNetworkEnabled()}
    allowedModules={workspaceModules(staff)}
    canManageAccess={staff?.role === "admin"}
  >{children}</StaffShell>;
}
