-- Change the included tea for these two editions only. Keep all pricing and inventory intact.
update public.catalog_products
set notes = notes || '{"vi":"Bạch Mẫu Đơn hoặc Bạch Trà Tiên","en":"White Peony or Bạch Trà Tiên white tea"}'::jsonb
where id in ('gift-box-huyen-kim-premium', 'gift-box-van-may-premium')
  and notes->>'vi' = 'Lục Trà Dệt Gạo Sen';
