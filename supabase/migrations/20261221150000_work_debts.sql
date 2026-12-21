-- Sổ nợ công việc: small operational debts with shippers, workers and suppliers
-- that are not tied to an order (order receivables stay in public.receivables).
create table if not exists public.work_debts (
  id uuid primary key default gen_random_uuid(),
  counterparty_name text not null check (char_length(btrim(counterparty_name)) between 1 and 120),
  counterparty_role text not null default '',
  contact_channel text not null default '' check (contact_channel in ('', 'zalo', 'phone', 'sms', 'other')),
  contact_value text not null default '',
  direction text not null check (direction in ('they_owe_us', 'we_owe_them')),
  amount numeric not null check (amount > 0),
  settled_amount numeric not null default 0 check (settled_amount >= 0),
  settlement_method text not null default '',
  status text not null default 'open' check (status in ('open', 'partial', 'settled', 'void')),
  note text not null default '',
  incurred_on date not null default current_date,
  settled_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_debts_settled_not_excessive check (settled_amount <= amount or status = 'void')
);
comment on table public.work_debts is 'Sổ nợ công việc — small operational debts with shippers, workers, suppliers (not order receivables).';
create index if not exists work_debts_open_idx on public.work_debts (status, counterparty_name) where status in ('open','partial');
alter table public.work_debts enable row level security;
drop policy if exists "work_debts: staff select" on public.work_debts;
drop policy if exists "work_debts: staff insert" on public.work_debts;
drop policy if exists "work_debts: staff update" on public.work_debts;
create policy "work_debts: staff select" on public.work_debts for select using (is_staff());
create policy "work_debts: staff insert" on public.work_debts for insert to authenticated with check (is_staff());
create policy "work_debts: staff update" on public.work_debts for update using (is_staff()) with check (is_staff());
