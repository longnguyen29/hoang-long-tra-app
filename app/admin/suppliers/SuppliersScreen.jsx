"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import SupplierLibrary from "@/components/staff/SupplierLibrary";

export default function SuppliersScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <SupplierLibrary key={userId} supabase={supabase} userId={userId}/>;
}
