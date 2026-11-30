import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { canOpenStaffPage } from '@/lib/staff-workspace';

// React shares this lookup only within the current server render.
export const staffPageSession = cache(async () => {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return { user: null, staff: null };
  const { data: staff, error } = await client.from('staff_roles').select().eq('user_id', user.id).maybeSingle();
  return { user, staff, failed: Boolean(error) };
});

export async function staffPageProps(path) {
  const { user, staff, failed } = await staffPageSession();
  if (!user) redirect('/admin/login');
  if (failed) redirect('/admin/workspace-unavailable');
  if (!canOpenStaffPage(staff, path)) redirect(staff ? '/admin/work' : '/admin');
  return { email: user.email || '', role: staff?.role || '' };
}
