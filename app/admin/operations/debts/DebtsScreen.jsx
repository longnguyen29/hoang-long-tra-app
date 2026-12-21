"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import WorkDebts from "@/components/staff/WorkDebts";

export default function DebtsScreen() {
  const { supabase } = useStaffClient();
  return <WorkDebts supabase={supabase}/>;
}
