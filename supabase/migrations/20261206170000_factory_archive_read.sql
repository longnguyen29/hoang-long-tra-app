-- Read-only window onto the retired factory app (kv_store hl-* collections) for staff.
-- kv_store stays locked (no table grants); this function returns a copy and can never write.
create function public.factory_archive() returns jsonb
language plpgsql stable security definer set search_path = pg_catalog, public as $$
declare result jsonb := '{}'; r record;
begin
  if auth.uid() is null or not public.is_staff() then raise exception 'staff_required'; end if;
  for r in select key, value, updated_at from public.kv_store where shared and key like 'hl-%' loop
    begin
      result := result || jsonb_build_object(r.key, jsonb_build_object('items', r.value::jsonb, 'updated_at', r.updated_at));
    exception when others then
      result := result || jsonb_build_object(r.key, jsonb_build_object('items', '[]'::jsonb, 'updated_at', r.updated_at, 'unreadable', true));
    end;
  end loop;
  return result;
end $$;
revoke all on function public.factory_archive() from public, anon;
grant execute on function public.factory_archive() to authenticated;
