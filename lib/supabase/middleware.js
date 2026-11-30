import { createServerClient } from "@supabase/ssr";
import { canOpenStaffPage } from "@/lib/staff-workspace";
import { sampleFollowupId } from "@/lib/sample-followup";
import { NextResponse } from "next/server";

export async function updateSession(request) {
  const path = request.nextUrl.pathname;
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAdminRoute = path === "/admin" || path.startsWith("/admin/");
  if (!isAdminRoute) return supabaseResponse;

  function redirect(pathname, followupId = "") {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    url.search = "";
    if (followupId) url.searchParams.set("followup", followupId);
    const response = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach(cookie => response.cookies.set(cookie));
    return response;
  }

  const followupId = sampleFollowupId(request.nextUrl.searchParams.get("followup"));
  if (path === "/admin/login") return user ? redirect(followupId ? "/admin/orders" : "/admin", followupId) : supabaseResponse;
  if (!user) return redirect("/admin/login", path === "/admin/orders" ? followupId : "");
  if (path === "/admin/workspace-unavailable") return supabaseResponse;

  const { data: staff, error } = await supabase
    .from("staff_roles").select().eq("user_id", user.id).maybeSingle();
  if (error) return redirect("/admin/workspace-unavailable");
  if (!canOpenStaffPage(staff, path)) {
    return redirect(staff && staff.role !== "admin" ? "/admin/work" : "/admin");
  }

  return supabaseResponse;
}
