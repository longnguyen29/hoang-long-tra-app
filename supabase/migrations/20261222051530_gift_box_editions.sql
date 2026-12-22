-- One sale unit per edition. Gift boxes have fixed prices and do not earn loose-tea volume discounts.
-- Leave stock untracked until there is a counted balance. Never reset live catalogue or stock on replay.
insert into public.catalog_products
  (id, name, notes, price, photo_url, pack_size, kind, line, available, flavors)
values
  ('gift-box-huyen-kim-standard', '{"vi":"Hộp quà Huyền Kim · Tiêu chuẩn","en":"Deep Green Gift Box · Standard"}', '{"vi":"Lục Trà Hoa Sen","en":"Lotus Blossom Green Tea"}', 500000, '/gifts/huyen-kim.webp', '1 hộp', 'goods', 'reserve', true, '[]'),
  ('gift-box-huyen-kim-premium', '{"vi":"Hộp quà Huyền Kim · Premium","en":"Deep Green Gift Box · Premium"}', '{"vi":"Lục Trà Dệt Gạo Sen","en":"Lotus Anther Green Tea"}', 850000, '/gifts/huyen-kim.webp', '1 hộp', 'goods', 'reserve', true, '[]'),
  ('gift-box-van-may-standard', '{"vi":"Hộp quà Vân Mây · Tiêu chuẩn","en":"Cloud Motif Gift Box · Standard"}', '{"vi":"Lục Trà Hoa Sen","en":"Lotus Blossom Green Tea"}', 1000000, '/gifts/van-may.webp', '1 hộp', 'goods', 'reserve', true, '[]'),
  ('gift-box-van-may-premium', '{"vi":"Hộp quà Vân Mây · Premium","en":"Cloud Motif Gift Box · Premium"}', '{"vi":"Lục Trà Dệt Gạo Sen","en":"Lotus Anther Green Tea"}', 1350000, '/gifts/van-may.webp', '1 hộp', 'goods', 'reserve', true, '[]'),
  ('gift-box-dong-hong-standard', '{"vi":"Hộp quà Đồng Hồng · Tiêu chuẩn","en":"Rose Gold Gift Box · Standard"}', '{"vi":"Lục Trà Sen và Lục Trà Lài","en":"Lotus Green Tea and Jasmine Green Tea"}', 1500000, '/gifts/dong-hong.webp', '1 hộp', 'goods', 'reserve', true, '[]'),
  ('gift-box-dong-hong-premium', '{"vi":"Hộp quà Đồng Hồng · Premium","en":"Rose Gold Gift Box · Premium"}', '{"vi":"Trà Móng Rồng và Bạch Trà Tiên","en":"Dragon Claw tea and Bạch Trà Tiên white tea"}', 2500000, '/gifts/dong-hong.webp', '1 hộp', 'goods', 'reserve', true, '[]'),
  ('gift-box-van-go-standard', '{"vi":"Hộp quà Vân Gỗ · Tiêu chuẩn","en":"Woodgrain Gift Box · Standard"}', '{"vi":"Phổ Nhĩ Sống, Trà Móng Rồng hoặc Bạch Trà Tiên","en":"Raw Pu-erh, Dragon Claw tea or Bạch Trà Tiên white tea"}', 3000000, '/gifts/van-go.webp', '1 hộp', 'goods', 'reserve', true, '[]'),
  ('gift-box-van-go-premium', '{"vi":"Hộp quà Vân Gỗ · Premium","en":"Woodgrain Gift Box · Premium"}', '{"vi":"Lục Trà Dệt Gạo Sen Thủ Công","en":"Green Tea Hand-Scented with Lotus Anthers"}', 5000000, '/gifts/van-go.webp', '1 hộp', 'goods', 'reserve', true, '[]')
on conflict (id) do nothing;
