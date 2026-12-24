-- Tên thẻ điểm BSC mẫu đang dùng gạch dài: "Bộ tiêu chí — Tháng 5/2026".
-- Màn "Quản lý BSC" liệt kê hàng chục thẻ nên trang đầy gạch dài (Impeccable: `em-dash-overuse`,
-- cadence của chữ do máy sinh). Đổi sang dấu chấm giữa "·" — ngắn hơn, đọc vẫn rõ ranh giới
-- "tên · kỳ". Chỉ chạm DỮ LIỆU MẪU của tổ chức demo, không đụng thẻ người dùng tự tạo.
UPDATE bsc_scorecards
SET name = replace(name, ' — ', ' · '),
    updated_at = NOW()
WHERE organization_id = '11111111-1111-1111-1111-111111111111'
  AND name LIKE '% — %';
