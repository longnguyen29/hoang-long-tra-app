"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import OperationsControl from "@/components/staff/OperationsControl";

export default function OperationsScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <OperationsControl supabase={supabase} email={email} role={role} onLogout={logout}/>;
}
