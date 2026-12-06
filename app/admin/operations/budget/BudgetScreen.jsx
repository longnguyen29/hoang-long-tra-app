"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import BudgetControl from "@/components/staff/BudgetControl";

export default function BudgetScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <BudgetControl supabase={supabase} email={email} role={role} onLogout={logout}/>;
}
