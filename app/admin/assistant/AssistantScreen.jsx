"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import AssistantDesk from "@/components/staff/AssistantDesk";

export default function AssistantScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <AssistantDesk supabase={supabase} userId={userId}/>;
}
