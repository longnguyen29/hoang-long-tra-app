create table public.hl_recorder_devices (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  code_hash text unique,
  expires_at timestamptz,
  token_hash text unique,
  paired_at timestamptz
);
alter table public.hl_recorder_devices enable row level security;
revoke all on public.hl_recorder_devices from public, anon, authenticated;
grant select,insert,update,delete on public.hl_recorder_devices to service_role;

alter table public.private_conversations
  add column recorder_id uuid unique,
  add column sync_state text check (sync_state in ('pending','done','manual')),
  add column sync_attempts int not null default 0,
  add column lease_until timestamptz;
