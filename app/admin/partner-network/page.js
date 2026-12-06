import { notFound } from "next/navigation";
import PartnerNetworkDesk from "@/components/staff/PartnerNetworkDesk";
import { partnerNetworkEnabled } from "@/lib/partner-network-server";
import { staffPageProps } from "@/lib/staff-page-session";

export const metadata = {
  title: "Mạng lưới đối tác | Hoàng Long",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function PartnerNetworkPage() {
  if (!partnerNetworkEnabled()) notFound();
  await staffPageProps("/admin/partner-network");
  return <PartnerNetworkDesk />;
}
