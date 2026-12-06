"use client";

import { useStaffClient } from "@/components/staff/useStaffClient";
import ProductDevelopmentDesk from "@/components/staff/ProductDevelopmentDesk";

export default function ProductDevelopmentScreen({ email, role, userId, modules }) {
  const { supabase, logout } = useStaffClient();
  return <ProductDevelopmentDesk key={userId} supabase={supabase} email={email} role={role} initialView="projects"/>;
}
