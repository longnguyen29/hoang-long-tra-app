"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import BusinessControl from "@/components/staff/BusinessControl";

export default function ControlScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <BusinessControl supabase={supabase} email={email} role={role} onLogout={logout}/>;
}
