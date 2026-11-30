"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { STR } from "@/lib/strings";
import MorningDesk from "@/components/staff/MorningDesk";

export default function DashboardScreen({email, role}) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  };

  const t = STR.vi;
  if (!role) {
    return (
      <main className="hl-admin-state hl-admin-state--denied">
        <section>
          <span className="hl-auth__seal" aria-hidden="true">皇龍</span>
          <h1>{t.loginNotStaff}</h1>
          <p>{email}</p>
          <button className="hl-button hl-button--secondary" onClick={logout}>{t.logout}</button>
        </section>
      </main>
    );
  }

  return <MorningDesk supabase={supabase} email={email} role={role} onLogout={logout} />;
}
