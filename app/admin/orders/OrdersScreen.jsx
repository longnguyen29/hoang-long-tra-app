"use client";

import Link from "next/link";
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

  return <>
    {(role === "admin" || role === "manager") && <Link className="hl-button hl-button--secondary" style={{ margin: "1rem var(--page-gutter)" }} href="/admin/orders/private">Trang mua riêng</Link>}
    <StaffWorkbench supabase={supabase} email={email} role={role} onLogout={logout}/>
  </>;
}
