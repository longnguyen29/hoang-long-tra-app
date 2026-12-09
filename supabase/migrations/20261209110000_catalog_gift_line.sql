-- Gift boxes are catalogue products on their own line, sold on /qua-tang.
alter table public.catalog_products drop constraint if exists catalog_products_line_check;
alter table public.catalog_products add constraint catalog_products_line_check
  check (line in ('everyday', 'reserve', 'sample', 'gift'));
