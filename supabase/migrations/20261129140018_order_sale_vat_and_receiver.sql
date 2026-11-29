begin;
create function public.sale_gross(net numeric, rate integer) returns numeric language sql immutable strict parallel safe
as $$ select net + round(net * rate / 100) $$;
alter table public.orders
  add column sale_vat_rate integer not null default 0 check (sale_vat_rate in (0,5,8,10)),
  add column payment_recipient text not null default 'hoang-long' check (payment_recipient in ('hoang-long','green-hill')),
  add column payment_bank jsonb,
  add column sale_payable_total numeric generated always as (public.sale_gross(estimated_total,sale_vat_rate)) stored;

-- Copy bank details at selection time so later profile edits cannot redirect an existing invoice.
create function public.set_order_sale_bank() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare profile jsonb;
begin
  if tg_op='UPDATE' then
    if new.sale_vat_rate=old.sale_vat_rate and new.payment_recipient=old.payment_recipient then
      new.payment_bank:=old.payment_bank; return new;
    end if;
    if exists(select 1 from public.receivables where order_id=old.id and status<>'void') then raise exception 'sale_terms_payment_locked'; end if;
  end if;
  if (new.sale_vat_rate<>0 or new.payment_recipient<>'hoang-long' or tg_op='UPDATE') and
     coalesce(auth.role(),'')<>'service_role' and not coalesce(public.is_staff(),false) then raise exception 'not_authorised'; end if;
  if new.payment_recipient='hoang-long' then new.payment_bank:=null;
  elsif tg_op='UPDATE' and old.payment_recipient='green-hill' then new.payment_bank:=old.payment_bank;
  else
    select details into profile from public.b2b_selling_entities where id='green-hill';
    if coalesce(profile->>'bankName','') !~* '^VietinBank([ ,]|$)' or coalesce(profile->>'bankAccount','') !~ '^[0-9]{6,19}$'
       or coalesce(trim(profile->>'bankHolder'),'')='' then raise exception 'green_hill_bank_unavailable'; end if;
    new.payment_bank:=jsonb_build_object('bin','970415','bankShortName',profile->>'bankName','accountNumber',profile->>'bankAccount','accountName',profile->>'bankHolder');
  end if;
  return new;
end $$;
revoke all on function public.set_order_sale_bank() from public,anon,authenticated;
create trigger order_sale_bank before insert or update of sale_vat_rate,payment_recipient,payment_bank on public.orders
for each row execute function public.set_order_sale_bank();

create function public.staff_submit_retail_order_with_terms(p_customer_name text,p_contact text,p_address text,p_tax_number text,p_note text,p_lines jsonb,
  p_total_items integer,p_estimated_total numeric,p_promo jsonb,p_payment_method text,p_vat_rate integer,p_recipient text)
returns table(id text,ts timestamptz,status text) language plpgsql security invoker set search_path=pg_catalog,public as $$
declare created record;
begin
  if not coalesce(public.is_staff(),false) then raise exception 'not_authorised'; end if;
  select * into strict created from public.submit_retail_order(p_customer_name,p_contact,p_address,p_tax_number,p_note,p_lines,p_total_items,p_estimated_total,p_promo,p_payment_method);
  update public.orders o set sale_vat_rate=p_vat_rate,payment_recipient=p_recipient where o.id=created.id;
  if not found then raise exception 'order_terms_not_saved'; end if;
  return query select created.id,created.ts,created.status;
end $$;
revoke all on function public.staff_submit_retail_order_with_terms(text,text,text,text,text,jsonb,integer,numeric,jsonb,text,integer,text) from public,anon;
grant execute on function public.staff_submit_retail_order_with_terms(text,text,text,text,text,jsonb,integer,numeric,jsonb,text,integer,text) to authenticated;

-- Keep net comparisons for pricing rules and use VAT-inclusive totals for ledger reconciliation.
do $migration$
declare source text;
begin
  select pg_get_functiondef('public.issue_receivable(text,text,date,date,text,text)'::regprocedure) into source;
  if position('v_order.estimated_total' in source)=0 then raise exception 'issue_receivable_definition_changed'; end if;
  execute replace(source,'v_order.estimated_total','v_order.sale_payable_total');
  select pg_get_functiondef('public.remove_order_line(text,integer,jsonb,text,uuid)'::regprocedure) into source;
  if position('round(v_order.estimated_total,2)' in source)=0 or position('round(v_estimated_total,2)' in source)=0 then raise exception 'remove_order_line_definition_changed'; end if;
  source:=replace(source,'round(v_order.estimated_total,2)','round(v_order.sale_payable_total,2)');
  execute replace(source,'round(v_estimated_total,2)','round(public.sale_gross(v_estimated_total,v_order.sale_vat_rate),2)');
end $migration$;
notify pgrst,'reload schema';
commit;
