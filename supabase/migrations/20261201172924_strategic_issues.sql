create table public.strategic_issues (
 id uuid primary key default gen_random_uuid(),
 title text not null check (char_length(title) between 1 and 160),
 category text not null default '' check (char_length(category)<=80),
 rank integer not null default 100 check (rank between 1 and 9999),
 priority text not null default 'high' check (priority in ('critical','high','medium','low')),
 status text not null default 'open' check (status in ('open','investigating','planned','in_progress','blocked','resolved','archived')),
 owner text not null default '' check (char_length(owner)<=160),
 impact text not null default '' check (char_length(impact)<=3000),
 plan text not null default '' check (char_length(plan)<=5000),
 next_action text not null default '' check (char_length(next_action)<=1000),
 success_criteria text not null default '' check (char_length(success_criteria)<=2000),
 target_date date,
 version integer not null default 1 check (version>0),
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null
);
alter table public.strategic_issues enable row level security;
revoke all on table public.strategic_issues from public, anon, authenticated;
grant select,insert,update on table public.strategic_issues to service_role;
