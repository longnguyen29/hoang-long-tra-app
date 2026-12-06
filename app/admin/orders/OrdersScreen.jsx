"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import SampleFollowups from "@/components/staff/SampleFollowups";
import StaffWorkbench from "@/components/staff/StaffWorkbench";

export default function OrdersScreen({email, role, followupId}) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  };

  if (followupId) return <main><SampleFollowups key={followupId} supabase={supabase} role={role} followupId={followupId}/></main>;

  // "Trang mua riêng" now lives in the sidebar under Bán hàng.
  return <StaffWorkbench supabase={supabase} email={email} role={role} onLogout={logout}/>;
}
