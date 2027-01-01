"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import CompanyDesk from "@/components/staff/CompanyDesk";

export default function CompanyScreen({ userId }) {
  const { supabase } = useStaffClient();
  return <CompanyDesk supabase={supabase} userId={userId}/>;
}
