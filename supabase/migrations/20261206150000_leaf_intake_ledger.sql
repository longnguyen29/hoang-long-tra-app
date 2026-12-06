-- Leaf intake ledger: the missing first half of the lot ledger.
-- grower (nông hộ, vùng) → fresh-leaf purchase → tea_batches (lô) → order_batch_allocations → order
-- Additive only. Nothing existing is renamed, rewritten or deleted.

create table public.leaf_growers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 160),
  region text not null default '' check (length(region) <= 80),
  commune text not null default '' check (length(commune) <= 120),
  phone text not null default '' check (length(phone) <= 40),
  notes text not null default '' check (length(notes) <= 2000),
  active boolean not null default true,
  legacy_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.leaf_purchases (
  id uuid primary key default gen_random_uuid(),
  purchased_on date not null,
  grower_id uuid references public.leaf_growers(id) on delete set null,
  grower_label text not null default '' check (length(grower_label) <= 160),
  region text not null default '' check (length(region) <= 80),
  leaf_type text not null default 'Búp tươi' check (length(btrim(leaf_type)) between 1 and 80),
  grade text not null default '' check (length(grade) <= 80),
  qty_kg numeric(10,2) not null check (qty_kg > 0 and qty_kg <= 100000),
  price_per_kg numeric(12,0) not null default 0 check (price_per_kg >= 0),
  amount numeric(14,0) generated always as (round(qty_kg * price_per_kg)) stored,
  paid boolean not null default false,
  notes text not null default '' check (length(notes) <= 2000),
  batch_id text references public.tea_batches(id) on delete set null,
  source text not null default 'admin' check (source in ('admin', 'factory_app')),
  legacy_id text unique,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (grower_id is not null or length(btrim(grower_label)) > 0)
);
create index leaf_purchases_date_idx on public.leaf_purchases (purchased_on desc);
create index leaf_purchases_batch_idx on public.leaf_purchases (batch_id) where batch_id is not null;
create index leaf_purchases_grower_idx on public.leaf_purchases (grower_id);

-- Dry output per lot, so yield and true leaf cost per finished kg can be computed.
alter table public.tea_batches add column if not exists produced_kg numeric(10,2) check (produced_kg is null or produced_kg >= 0);

create or replace function public.leaf_touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger leaf_growers_touch before update on public.leaf_growers for each row execute function public.leaf_touch_updated_at();
create trigger leaf_purchases_touch before update on public.leaf_purchases for each row execute function public.leaf_touch_updated_at();

alter table public.leaf_growers enable row level security;
alter table public.leaf_purchases enable row level security;
create policy "leaf_growers: staff read" on public.leaf_growers for select to authenticated using (public.is_staff());
create policy "leaf_growers: staff insert" on public.leaf_growers for insert to authenticated with check (public.is_staff());
create policy "leaf_growers: staff update" on public.leaf_growers for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "leaf_growers: manager delete" on public.leaf_growers for delete to authenticated using (public.is_staff_manager());
create policy "leaf_purchases: staff read" on public.leaf_purchases for select to authenticated using (public.is_staff());
create policy "leaf_purchases: staff insert" on public.leaf_purchases for insert to authenticated with check (public.is_staff() and source = 'admin');
create policy "leaf_purchases: staff update" on public.leaf_purchases for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "leaf_purchases: manager delete" on public.leaf_purchases for delete to authenticated using (public.is_staff_manager());
revoke all on public.leaf_growers, public.leaf_purchases from anon;

-- Yield and leaf cost per lot (respects the caller's RLS).
create view public.leaf_batch_yield with (security_invoker = true) as
select b.id as batch_id, b.code, b.status, b.produced_kg,
       coalesce(sum(p.qty_kg), 0) as leaf_kg,
       coalesce(sum(p.amount), 0) as leaf_cost,
       count(p.id) as purchase_count,
       case when coalesce(sum(p.qty_kg), 0) > 0 and b.produced_kg > 0 then round(b.produced_kg / sum(p.qty_kg) * 100, 1) end as yield_pct,
       case when b.produced_kg > 0 then round(coalesce(sum(p.amount), 0) / b.produced_kg) end as leaf_cost_per_dry_kg
from public.tea_batches b
left join public.leaf_purchases p on p.batch_id = b.id
group by b.id;
grant select on public.leaf_batch_yield to authenticated;

-- Manager-triggered, idempotent copy of the factory app's records (kv_store hl-farmers / hl-purchases).
-- Never touches kv_store. Imported rows are marked source='factory_app' so they can be reviewed or removed.
create function public.import_factory_leaf_records() returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare farmers jsonb; purchases jsonb; f jsonb; p jsonb; g uuid; n_g int := 0; n_p int := 0; label text;
begin
  if auth.uid() is null or not public.is_staff_manager() then raise exception 'manager_required'; end if;
  select coalesce(value::jsonb, '[]') into farmers from public.kv_store where key = 'hl-farmers' and shared;
  select coalesce(value::jsonb, '[]') into purchases from public.kv_store where key = 'hl-purchases' and shared;
  for f in select * from jsonb_array_elements(coalesce(farmers, '[]')) loop
    insert into public.leaf_growers (name, region, phone, notes, legacy_id)
    values (left(coalesce(nullif(btrim(f->>'name'), ''), 'Nông hộ chưa đặt tên'), 160), left(coalesce(f->>'vung', f->>'region', ''), 80),
            left(coalesce(f->>'phone', ''), 40), left(coalesce(f->>'notes', ''), 2000), f->>'id')
    on conflict (legacy_id) do nothing;
    if found then n_g := n_g + 1; end if;
  end loop;
  for p in select * from jsonb_array_elements(coalesce(purchases, '[]')) loop
    if coalesce((p->>'qty')::numeric, 0) <= 0 then continue; end if;
    select id into g from public.leaf_growers where legacy_id = p->>'farmerId';
    label := case when g is null then 'Nông hộ từ app xưởng (' || left(coalesce(p->>'farmerId', '?'), 20) || ')' else '' end;
    insert into public.leaf_purchases (purchased_on, grower_id, grower_label, leaf_type, grade, qty_kg, price_per_kg, paid, notes, source, legacy_id, created_by)
    values (((p->>'date')::timestamptz at time zone 'Asia/Ho_Chi_Minh')::date, g, label,
            left(coalesce(nullif(p->>'teaType', ''), 'Búp tươi'), 80), left(coalesce(p->>'grade', ''), 80),
            (p->>'qty')::numeric, greatest(coalesce((p->>'price')::numeric, 0), 0), coalesce((p->>'paid')::boolean, false),
            left(coalesce(p->>'notes', ''), 2000), 'factory_app', p->>'id', auth.uid())
    on conflict (legacy_id) do nothing;
    if found then n_p := n_p + 1; end if;
  end loop;
  return jsonb_build_object('growers', n_g, 'purchases', n_p);
end $$;
revoke all on function public.import_factory_leaf_records() from public, anon;
grant execute on function public.import_factory_leaf_records() to authenticated;
