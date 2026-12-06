"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import WorkBoard from "@/components/staff/WorkBoard";

export default function WorkScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <WorkBoard supabase={supabase} userId={userId} email={email} role={role} onLogout={logout}/>;
}
