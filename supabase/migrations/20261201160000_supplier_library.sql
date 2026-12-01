-- Supplier discovery is an extension of the existing internal supplier register.
alter table public.supplier_profiles
 add column library_category text not null default 'Chưa phân loại' check(length(btrim(library_category)) between 1 and 80),
 add column library_contact text not null default '' check(length(library_contact)<=1000),
 add column library_note text not null default '' check(length(library_note)<=4000),
 add column library_favorite boolean not null default false,
 add column library_reviewed boolean not null default false,
 add column library_images text[] not null default '{}' check(cardinality(library_images)<=8);

-- Private evidence must never be placed in the public catalog images bucket.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('supplier-evidence','supplier-evidence',false,8388608,array['image/jpeg','image/png','image/webp','image/gif','image/avif']);
-- Restrictive policy also guards against unrelated permissive storage policies.
create policy supplier_evidence_manager_boundary on storage.objects as restrictive for all to public
 using(bucket_id <> 'supplier-evidence' or (auth.uid() is not null and public.is_staff_manager()))
 with check(bucket_id <> 'supplier-evidence' or (auth.uid() is not null and public.is_staff_manager()));
create policy supplier_evidence_read on storage.objects for select to authenticated
 using(bucket_id='supplier-evidence' and public.is_staff_manager());
create policy supplier_evidence_insert on storage.objects for insert to authenticated
 with check(bucket_id='supplier-evidence' and public.is_staff_manager() and (storage.foldername(name))[1]=auth.uid()::text);
create policy supplier_evidence_delete on storage.objects for delete to authenticated
 using(bucket_id='supplier-evidence' and public.is_staff_manager());
create policy supplier_evidence_insert_boundary on storage.objects as restrictive for insert to public
 with check(bucket_id<>'supplier-evidence' or (storage.foldername(name))[1]=auth.uid()::text);
create policy supplier_evidence_no_update on storage.objects as restrictive for update to public
 using(bucket_id<>'supplier-evidence') with check(bucket_id<>'supplier-evidence');
create policy supplier_evidence_preserve_linked on storage.objects as restrictive for delete to authenticated
 using(bucket_id<>'supplier-evidence' or not exists(
  select 1 from public.supplier_profiles s where storage.objects.name=any(s.library_images)
 ));

create function public.supplier_library_save(p_vendor_id text,p_expected_version integer,p_input jsonb,p_images text[])
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare r public.supplier_profiles; title text; cat text; contact text; memo text; paths text[]; reason text:='Cập nhật kho nhà cung cấp'; path text;
begin
 if auth.uid() is null or not public.is_staff_manager() then raise exception 'manager_required'; end if;
 perform public.product_development_fields(p_input,array['name','category','contact','note','favorite','reviewed'],'{}','{}',array['favorite','reviewed']);
 title:=btrim(coalesce(p_input->>'name',''));
 cat:=coalesce(nullif(btrim(p_input->>'category'),''),'Chưa phân loại');
 contact:=btrim(coalesce(p_input->>'contact',''));
 memo:=btrim(coalesce(p_input->>'note',''));
 paths:=coalesce(p_images,'{}');
 if length(title)>200 or length(cat)>80 or length(contact)>1000 or length(memo)>4000 or cardinality(paths)>8 or array_position(paths,null) is not null then raise exception 'invalid_supplier_library_input'; end if;
 if cardinality(paths)<>(select count(distinct x) from unnest(paths) x) then raise exception 'duplicate_supplier_image'; end if;
 if p_vendor_id is not null then
  select * into r from public.supplier_profiles where vendor_id=p_vendor_id for update;
  if not found then raise exception 'development_supplier_missing'; end if;
  if r.version is distinct from p_expected_version then raise exception 'development_version_conflict'; end if;
 end if;
 foreach path in array paths loop
  if path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|gif|avif)$' or
   not exists(select 1 from storage.objects o where o.bucket_id='supplier-evidence' and o.name=path) or
   (not (path=any(coalesce(r.library_images,'{}'))) and split_part(path,'/',1)<>auth.uid()::text)
  then raise exception 'invalid_supplier_image'; end if;
  if exists(select 1 from public.supplier_profiles s where s.vendor_id is distinct from p_vendor_id and path=any(s.library_images)) then raise exception 'supplier_image_already_linked'; end if;
 end loop;
 if p_vendor_id is null then
  if p_expected_version is distinct from 0 or (title='' and contact='' and memo='' and cardinality(paths)=0) then raise exception 'supplier_capture_required'; end if;
  r:=jsonb_populate_record(null::public.supplier_profiles,public.product_development_save_supplier(null,0,jsonb_build_object('name',coalesce(nullif(title,''),'Đầu mối chưa đặt tên'),'reason','Lưu đầu mối từ kho nhà cung cấp')));
 else
  if title='' then raise exception 'invalid_supplier_identity'; end if;
  -- Keep the full existing profile and verification history intact.
  r:=jsonb_populate_record(null::public.supplier_profiles,public.product_development_save_supplier(p_vendor_id,p_expected_version,jsonb_build_object('name',title,'reason',reason)));
 end if;
 perform set_config('hl.development_reason',reason,true);
 update public.supplier_profiles set library_category=cat,library_contact=contact,library_note=memo,
  library_favorite=coalesce((p_input->>'favorite')::boolean,false),library_reviewed=coalesce((p_input->>'reviewed')::boolean,false),
  library_images=paths,updated_at=now() where vendor_id=r.vendor_id returning * into r;
 return to_jsonb(r);
end $$;
revoke all on function public.supplier_library_save(text,integer,jsonb,text[]) from public,anon,authenticated;
grant execute on function public.supplier_library_save(text,integer,jsonb,text[]) to authenticated;
