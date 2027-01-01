import { houseDateKey } from './dashboard-calendar.js';
import { readReceivables, isOverdueReceivable } from './receivable-worklist.js';

// Reads everything the desk judges. Any failed read fails the whole load: a
// partial list must never look like a clear one.
export async function loadCompanyDesk(supabase) {
  const today = houseDateKey();
  const armed = await supabase.rpc('ensure_government_obligation_occurrences', { p_year: Number(today.slice(0, 4)) });
  const results = await Promise.all([
    supabase.from('company_papers').select('*').order('created_at'),
    supabase.from('company_checks').select('*'),
    supabase.from('government_obligations').select('*').order('created_at'),
    supabase.from('dashboard_plans').select('id,kind,title,event_on,status,obligation_id').eq('kind', 'obligation').eq('status', 'pending').order('event_on').limit(200),
    supabase.from('expense_inbox').select('status,incurred_on').eq('status', 'unsorted').limit(1000),
    readReceivables(supabase, 'id,order_id,total,paid,status,due_at,issued_at'),
  ]);
  const failed = [armed, ...results].find(result => result.error);
  if (failed) throw failed.error;
  const [papers, checks, obligations, plans, expenses, receivables] = results.map(result => result.data || []);
  return { today, papers, checks, obligations, plans, expenses, overdue: receivables.filter(row => isOverdueReceivable(row, today)).length };
}
