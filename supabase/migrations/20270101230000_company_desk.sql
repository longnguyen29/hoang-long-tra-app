-- Sổ công ty: company papers (with expiry) and month-close / company-setup ticks.
-- State deadlines stay in government_obligations; this adds no second calendar.
begin;

create table public.company_papers (
  id uuid primary key default gen_random_uuid(),
  seed_key text unique check (seed_key is null or char_length(seed_key) between 1 and 80),
  title text not null check (char_length(btrim(title)) between 1 and 180),
  grp text not null default 'other' check (grp in ('legal','tax','food','brand','people','contract','other')),
  entity text not null default '' check (char_length(entity) <= 120),
  status text not null default 'unknown' check (status in ('unknown','missing','doing','have','na')),
  reference_no text not null default '' check (char_length(reference_no) <= 120),
  issuer text not null default '' check (char_length(issuer) <= 180),
  issued_on date,
  expires_on date,
  lead_days integer not null default 60 check (lead_days between 0 and 365),
  kept_at text not null default '' check (char_length(kept_at) <= 240),
  owner_name text not null default '' check (char_length(owner_name) <= 120),
  next_action text not null default '' check (char_length(next_action) <= 300),
  next_on date,
  note text not null default '' check (char_length(note) <= 3000),
  files jsonb not null default '[]' check (jsonb_typeof(files) = 'array' and jsonb_array_length(files) <= 12),
  version integer not null default 1,
  created_by uuid not null default auth.uid() references auth.users(id),
  updated_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (issued_on is null or expires_on is null or expires_on >= issued_on)
);

create table public.company_checks (
  scope text not null check (scope = 'setup' or scope ~ '^month:[0-9]{4}-(0[1-9]|1[0-2])$'),
  key text not null check (key ~ '^[a-z0-9-]{1,60}$'),
  status text not null default 'done' check (status in ('todo','doing','done','na')),
  note text not null default '' check (char_length(note) <= 1000),
  updated_by uuid not null default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (scope, key)
);

alter table public.company_papers enable row level security;
alter table public.company_checks enable row level security;
revoke all on public.company_papers, public.company_checks from public, anon, authenticated;
grant select, insert, update on public.company_papers, public.company_checks to authenticated;
grant all on public.company_papers, public.company_checks to service_role;
-- Same gate as the company documents desk: verified manager with that module.
create policy company_papers_manager on public.company_papers for all to authenticated
  using ((select public.b2b_current_document_manager()))
  with check ((select public.b2b_current_document_manager()));
create policy company_checks_manager on public.company_checks for all to authenticated
  using ((select public.b2b_current_document_manager()))
  with check ((select public.b2b_current_document_manager()));

create function public.company_row_touch() returns trigger
language plpgsql set search_path = pg_catalog, public as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  if tg_table_name = 'company_papers' and tg_op = 'UPDATE' then
    new.version := old.version + 1;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;
revoke all on function public.company_row_touch() from public, anon, authenticated;
create trigger company_papers_touch before insert or update on public.company_papers
  for each row execute function public.company_row_touch();
create trigger company_checks_touch before insert or update on public.company_checks
  for each row execute function public.company_row_touch();

-- One renewal reminder per paper in the existing calendar and Telegram queue.
-- Files and reference numbers never enter the reminder text.
create function public.company_paper_reminder() returns trigger
language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_key text := 'company-paper:' || new.id;
  v_on date;
begin
  if new.status <> 'have' or new.expires_on is null or new.expires_on <= v_today then
    update public.dashboard_plans set status = 'cancelled', notify_telegram = false, updated_at = now()
      where seed_key = v_key and status = 'pending';
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = new.status and old.expires_on is not distinct from new.expires_on
    and old.lead_days = new.lead_days and old.title = new.title then return new; end if;
  v_on := greatest(new.expires_on - new.lead_days, v_today + 1);
  insert into public.dashboard_plans (user_id, kind, title, notes, event_on, remind_days, notify_telegram, href, seed_key)
  values (new.created_by, 'event', 'Chuẩn bị gia hạn: ' || new.title,
    'Hết hạn ' || to_char(new.expires_on, 'DD/MM/YYYY'), v_on, 1, true, '/admin/company?tab=papers', v_key)
  on conflict (user_id, seed_key) do update set title = excluded.title, notes = excluded.notes,
    event_on = excluded.event_on, notify_telegram = true, status = 'pending', completed_at = null,
    notification_claimed_at = null, updated_at = now();
  return new;
end $$;
revoke all on function public.company_paper_reminder() from public, anon, authenticated;
create trigger company_papers_reminder after insert or update on public.company_papers
  for each row execute function public.company_paper_reminder();

-- Scans are private. Older versions are kept, so there is no update or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('company-papers', 'company-papers', false, 15728640,
  array['application/pdf','image/jpeg','image/png','image/webp']);
create policy company_papers_boundary on storage.objects as restrictive for all to public
  using (bucket_id <> 'company-papers' or (select public.b2b_current_document_manager()))
  with check (bucket_id <> 'company-papers' or (select public.b2b_current_document_manager()));
create policy company_papers_read on storage.objects for select to authenticated
  using (bucket_id = 'company-papers' and (select public.b2b_current_document_manager()));
create policy company_papers_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'company-papers' and (select public.b2b_current_document_manager())
    and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
