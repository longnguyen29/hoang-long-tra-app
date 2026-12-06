"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import HouseControl from "@/components/staff/HouseControl";

export default function HouseScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <HouseControl supabase={supabase} email={email} role={role} onLogout={logout}/>;
}
