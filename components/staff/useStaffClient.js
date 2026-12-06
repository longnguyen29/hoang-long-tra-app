"use client";

import { useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Browser Supabase client + logout for admin screens. Access is already
// checked on the server by staffPageProps(), so screens never re-check it.
export function useStaffClient() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }, [router, supabase]);
  return { supabase, logout };
}
