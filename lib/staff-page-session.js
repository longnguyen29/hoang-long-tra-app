import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { canOpenStaffPage, workspaceModules } from '@/lib/staff-workspace';

// React shares this lookup only within the current server render.
export const staffPageSession = cache(async () => {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return { user: null, staff: null };
  const { data: staff, error } = await client.from('staff_roles').select().eq('user_id', user.id).maybeSingle();
  return { user, staff, failed: Boolean(error) };
});

// Every /admin page calls this on the server before rendering: signed in,
// staff row readable, and allowed to open this module. `managerOnly` pages
// also refuse employees even if a module list were widened by mistake.
export async function staffPageProps(path, { managerOnly = false } = {}) {
  const { user, staff, failed } = await staffPageSession();
  if (!user) redirect('/admin/login');
  if (failed) redirect('/admin/workspace-unavailable');
  if (!canOpenStaffPage(staff, path)) redirect(staff ? '/admin/work' : '/admin');
  if (managerOnly && !['admin', 'manager'].includes(staff?.role)) redirect('/admin/work');
  return { email: user.email || '', role: staff?.role || '', userId: user.id, modules: workspaceModules(staff) };
}
