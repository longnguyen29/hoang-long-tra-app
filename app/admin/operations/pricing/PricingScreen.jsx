"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import PricingControl from "@/components/staff/PricingControl";

export default function PricingScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <PricingControl supabase={supabase} email={email}/>;
}
