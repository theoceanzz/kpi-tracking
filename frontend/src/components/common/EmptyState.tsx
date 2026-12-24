import { Inbox } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  title: string
  description?: string
  action?: React.ReactNode
  /** Icon phù hợp ngữ cảnh (mặc định: khay rỗng). Truyền component lucide, không phải element. */
  icon?: LucideIcon
}

/**
 * Trạng thái rỗng: nói rõ VÌ SAO trống và LÀM GÌ tiếp theo. Chỉ có tiêu đề mà không có
 * mô tả/hành động thì người dùng không biết là chưa có dữ liệu hay lỗi tải.
 */
export default function EmptyState({ title, description, action, icon: Icon = Inbox }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {/* Biểu tượng đứng CẠNH tiêu đề chứ không nằm trong ô vuông bo góc phía trên: ô biểu tượng
          xếp trên tiêu đề là mẫu thẻ tính năng mà mọi công cụ sinh giao diện đều đổ ra
          (Impeccable `icon-tile-stack`). Tiêu đề là h2 để không nhảy cấp sau h1 của trang. */}
      <h2 className="text-section-title flex items-center gap-2">
        <Icon className="text-[var(--color-muted-foreground)]" size={20} strokeWidth={1.75} aria-hidden="true" />
        {title}
      </h2>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-[var(--color-muted-foreground)]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
