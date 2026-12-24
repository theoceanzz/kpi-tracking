/**
 * Màu do tổ chức tự cấu hình (mức xếp loại, hạng mục BSC, nhãn danh sách việc…) được chọn để NHÌN
 * rõ trên nền trắng của bảng cấu hình, nhưng dùng thẳng làm MÀU CHỮ thì phần lớn trượt WCAG AA:
 * emerald #10b981 trên nền muted chỉ 2.3:1, lime #84cc16 chỉ 1.8:1.
 *
 * `configTextColor` trộn màu đó về phía màu chữ của giao diện: bản sáng ra tông đậm, bản tối ra
 * tông nhạt, cả hai vẫn giữ đúng sắc màu người dùng chọn. Dùng cho CHỮ; nền và viền vẫn lấy màu
 * gốc (pha loãng) vì chúng không phải chữ.
 */
export function configTextColor(color?: string | null, fallback = 'var(--color-foreground)') {
  if (!color) return fallback
  return `color-mix(in srgb, ${color} 45%, var(--color-foreground))`
}

/** Nền nhạt cùng sắc với màu cấu hình (14% màu trên nền thẻ). */
export function configSoftBg(color?: string | null, fallback = 'var(--color-muted)') {
  if (!color) return fallback
  return `color-mix(in srgb, ${color} 14%, var(--color-card))`
}
