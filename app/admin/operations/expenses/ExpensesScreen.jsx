"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import ExpenseInbox from "@/components/staff/ExpenseInbox";

export default function ExpensesScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <ExpenseInbox supabase={supabase} userId={userId} email={email} role={role} onLogout={logout}/>;
}
