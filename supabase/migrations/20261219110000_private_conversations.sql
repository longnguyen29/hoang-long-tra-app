begin;
create table public.private_conversations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  called_at timestamptz not null default now(),
  contact text not null check (length(contact) between 1 and 160),
  source text not null,
  drive_id text,
  audio_path text check (audio_path is null or split_part(audio_path,'/',1) = owner_id::text),
  transcript text not null check (length(transcript) between 1 and 100000),
  digest jsonb not null
);
create index private_conversations_recent on public.private_conversations(owner_id, called_at desc);
alter table public.private_conversations enable row level security;
revoke all on public.private_conversations from public, anon, authenticated;
grant select, insert, delete on public.private_conversations to authenticated;
grant update (digest) on public.private_conversations to authenticated;
create policy own_admin_calls on public.private_conversations for all to authenticated
using (
  owner_id = (select auth.uid()) and exists (
    select 1 from public.staff_roles where user_id = (select auth.uid()) and role = 'admin'
  )
);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('hl-call-audio','hl-call-audio',false,50000000,array['audio/*','video/mp4','video/webm','application/ogg']);
create policy own_call_audio_read on storage.objects for select to authenticated
using (bucket_id='hl-call-audio' and (storage.foldername(name))[1]=(select auth.uid())::text
  and exists(select 1 from public.staff_roles where user_id=(select auth.uid()) and role='admin'));
create policy own_call_audio_insert on storage.objects for insert to authenticated
with check (bucket_id='hl-call-audio' and (storage.foldername(name))[1]=(select auth.uid())::text
  and exists(select 1 from public.staff_roles where user_id=(select auth.uid()) and role='admin'));
create policy own_call_audio_delete on storage.objects for delete to authenticated
using (bucket_id='hl-call-audio' and (storage.foldername(name))[1]=(select auth.uid())::text
  and exists(select 1 from public.staff_roles where user_id=(select auth.uid()) and role='admin'));
commit;
