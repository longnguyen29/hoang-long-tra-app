"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import KnowledgeCentre from "@/components/staff/KnowledgeCentre";

export default function KnowledgeScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <KnowledgeCentre supabase={supabase} email={email} role={role}/>;
}
