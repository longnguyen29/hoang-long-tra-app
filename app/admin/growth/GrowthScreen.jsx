"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import GrowthLab from "@/components/staff/GrowthLab";
import GrowthMissions from "@/components/staff/GrowthMissions";

export default function GrowthScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <><GrowthMissions userId={userId} supabase={supabase} allowedModules={modules}/><div id="growth-lab-workbench"><GrowthLab supabase={supabase} email={email} role={role}/></div></>;
}
