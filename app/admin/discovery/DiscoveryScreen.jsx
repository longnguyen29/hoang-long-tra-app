"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import ProspectDiscovery from "@/components/staff/ProspectDiscovery";

export default function DiscoveryScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <ProspectDiscovery supabase={supabase}/>;
}
