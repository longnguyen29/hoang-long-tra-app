-- Only Vân Gỗ Premium has a fixed three-round tea. Both loose teas remain on sale.
update public.catalog_products
set notes = notes || '{"vi":"Lục Trà Dệt Gạo Sen · Ướp thủ công 3 lần","en":"Green tea hand-scented with lotus anthers in 3 rounds"}'::jsonb
where id = 'gift-box-van-go-premium'
  and notes->>'vi' = 'Lục Trà Dệt Gạo Sen · Ướp thủ công 3 lần hoặc 7 lần';
