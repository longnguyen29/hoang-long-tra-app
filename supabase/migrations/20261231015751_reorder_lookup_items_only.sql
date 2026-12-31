-- The public "Ordered before?" lookup needs only a phone or email, so it must not
-- return anything that identifies the customer. Items only: no name, address, tax
-- number, price or photo. The return shape is unchanged so pages already open keep
-- working; the identity columns are blank and contact echoes what the caller typed.
create or replace function public.reorder_lookup(p_type text, p_contact text)
returns table(lines jsonb, customer_name text, contact text, address text, tax_number text)
language sql
stable
security definer
set search_path to 'public'
as $$
  select
    coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'name', item.value->'name',
        'qty', item.value->'qty',
        'unit', item.value->'unit',
        'weight', item.value->'weight',
        'productId', item.value->'productId'
      )) order by item.ordinality)
      from jsonb_array_elements(o.lines) with ordinality as item(value, ordinality)
    ), '[]'::jsonb),
    ''::text,
    p_contact,
    ''::text,
    ''::text
  from orders o
  where btrim(coalesce(p_contact, '')) <> ''
    and o.type = p_type
    and lower(o.contact) = lower(p_contact)
  order by o.ts desc
  limit 1;
$$;

revoke all on function public.reorder_lookup(text, text) from public;
grant execute on function public.reorder_lookup(text, text) to anon, authenticated;
