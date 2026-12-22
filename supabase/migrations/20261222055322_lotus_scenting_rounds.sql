-- State the number of scenting rounds on the gift and both loose teas.
update public.catalog_products
set notes = notes || '{"vi":"Lục Trà Dệt Gạo Sen · Ướp thủ công 3 lần hoặc 7 lần","en":"Green tea hand-scented with lotus anthers in 3 or 7 rounds"}'::jsonb
where id = 'gift-box-van-go-premium'
  and notes->>'vi' = 'Lục Trà Dệt Gạo Sen Thủ Công';

update public.catalog_products
set name = name || jsonb_build_object(
      'vi', 'Lục Trà Dệt Gạo Sen · Ướp ' || tea.rounds || ' lần',
      'en', 'Lotus-Scented Green Tea · ' || tea.rounds || ' Scenting Rounds'
    ),
    notes = notes || jsonb_build_object(
      'vi', 'Lục trà được ướp ' || tea.rounds || ' lần với gạo sen, phần bao phấn của hoa sen.' ||
        case when tea.rounds = 3 then ' Hương sen dịu, vị ngọt thanh.' else '' end,
      'en', 'Green tea scented with lotus anthers in ' || tea.rounds || ' separate rounds.' ||
        case when tea.rounds = 3 then ' Delicate lotus fragrance with a clean, sweet finish.' else '' end
    )
from (values ('tra-gao-sen-3-lan', 3), ('tra-gao-sen-7-lan', 7)) as tea(product_id, rounds)
where id = tea.product_id and name->>'vi' = 'Trà Gạo Sen ' || tea.rounds || ' Lần';
