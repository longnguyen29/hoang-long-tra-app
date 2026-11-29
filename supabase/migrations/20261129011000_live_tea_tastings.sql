begin;
create table public.tea_tasting_sheets (
  id uuid primary key,
  tea text not null check (length(trim(tea)) between 1 and 160),
  notes text not null check (length(notes) <= 3000),
  infusions jsonb not null check (
    jsonb_typeof(infusions) = 'array' and jsonb_array_length(infusions) between 1 and 100
  ),
  submitted_by uuid not null references auth.users(id),
  submitted_at timestamptz not null default now(),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  opportunity_id text references public.trade_opportunities(id) on delete restrict,
  check ((approved_at is null) = (approved_by is null)),
  check (opportunity_id is null or approved_at is not null)
);
create index tea_tasting_sheets_author on public.tea_tasting_sheets(submitted_by, submitted_at desc);
create index tea_tasting_sheets_customer on public.tea_tasting_sheets(opportunity_id, submitted_at desc);
create index tea_tasting_sheets_pending on public.tea_tasting_sheets(submitted_at desc) where approved_at is null;
alter table public.tea_tasting_sheets enable row level security;
revoke all on public.tea_tasting_sheets from public, anon, authenticated, service_role;
grant select, insert on public.tea_tasting_sheets to service_role;
grant update(approved_by, approved_at, opportunity_id) on public.tea_tasting_sheets to service_role;
notify pgrst, 'reload schema';
commit;
