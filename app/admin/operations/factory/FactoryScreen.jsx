"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import FactoryArchive from "@/components/staff/FactoryArchive";

export default function FactoryScreen() {
  const { supabase } = useStaffClient();
  return <FactoryArchive supabase={supabase}/>;
}
