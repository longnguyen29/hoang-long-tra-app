"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import AccountingBooks from "@/components/staff/AccountingBooks";

export default function AccountingScreen() {
  const { supabase } = useStaffClient();
  return <AccountingBooks supabase={supabase}/>;
}
