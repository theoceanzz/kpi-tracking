import { useEffect, useState, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useWorkspaceTabs } from './WorkspaceTabs'
import { useTranslation } from 'react-i18next'
import { tourAnchor } from '@/components/common/tours/anchors'

export interface WorkspaceStat {
  label: string
  value: ReactNode
  icon?: LucideIcon
}

export interface WorkspaceHeaderProps {
  /** Chỉ dùng khi trang KHÔNG có tab cấp 2 — có tab thì chính tab đang mở là tiêu đề. */
  title?: string
  description?: string
  stats?: WorkspaceStat[]
  actions?: ReactNode
  /** Neo cho tour hướng dẫn (vd `tour-periods-header`). */
  id?: string
  className?: string
  /** Nội dung phụ xếp dưới thân card, trong cùng khung viền. */
  children?: ReactNode
}

/**
 * Khối mở đầu chuẩn của mọi màn trong nhóm "Thiết lập công cụ": hàng tab cấp 2 nằm
 * ngay trên mặt card, rồi tới mô tả, số liệu và nút hành động.
 *
 * Tab cấp 2 cố ý KHÔNG dùng khối pill nền xám như trước. Pill có nền riêng, chữ
 * `uppercase font-semibold` và padding rộng nên đọc nặng hơn cả hàng tab cấp 1 ở trên nó
 * — phân cấp bị lộn ngược. Ở đây tab cấp 2 nhỏ hơn cấp 1 một bậc và nằm trong viền
 * card, nên quan hệ "tab này điều khiển card này" thấy được ngay mà không cần thêm màu
 * hay khối nào.
 *
 * Tiêu đề lớn cũng bỏ: breadcrumb trên header và tab đang sáng đã nói đúng chỗ đứng,
 * lặp lại lần thứ ba bằng chữ 4xl chỉ tốn chiều cao.
 */
export default function WorkspaceHeader({
  title,
  description,
  stats,
  actions,
  id,
  className,
  children,
}: WorkspaceHeaderProps) {
  const { t } = useTranslation('shared')
  const ctx = useWorkspaceTabs()
  const claim = ctx?.claim
  const publishSlot = ctx?.setActionSlot

  useEffect(() => claim?.(), [claim])

  // Chỗ đáp cho nút mà tab con gửi lên. Giữ node ở state cục bộ rồi mới công bố lên
  // context trong effect, thay vì đưa thẳng setter của context vào `ref` — làm vậy
  // là ghi vào state của component khác ngay giữa lượt render.
  const [slotEl, setSlotEl] = useState<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!publishSlot) return
    publishSlot(slotEl)
    return () => publishSlot(null)
  }, [publishSlot, slotEl])

  const tabs = ctx?.tabs ?? []
  const showTabs = tabs.length > 1
  // Trong phạm vi provider thì luôn dựng thân card: tab con có thể gửi nút lên qua
  // `WorkspaceHeaderActions`, mà lúc render này chưa biết nó có gửi hay không.
  const hasBody = Boolean(ctx || title || description || stats?.length || actions || children)

  if (!showTabs && !hasBody) return null

  return (
    <section
      // Neo mặc định cho hướng dẫn. Mọi mục trong "Thiết lập công cụ" đều mở đầu bằng
      // khối này, nên có một id ổn định ở đây là mỗi mục tự có điểm bám mà không phải
      // sửa từng file. Trang nào cần neo riêng thì truyền `id` như cũ và ghi đè.
      id={id ?? 'tour-workspace-card'}
      {...tourAnchor('ws.header')}
      className={cn(
        'overflow-hidden rounded-card border border-[var(--color-border)] bg-[var(--color-card)]',
        className
      )}
    >
      {showTabs && (
        <nav
          id="tour-workspace-tabs"
          {...tourAnchor('ws.tabs')}
          aria-label={t('WorkspaceHeader.subSections')}
          className="flex items-stretch px-2 border-b border-[var(--color-border)] overflow-x-auto overflow-y-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map(tab => {
            const Icon = tab.icon
            const isActive = tab.key === ctx?.activeTab
            return (
              <button
                key={tab.key}
                type="button"
                {...tourAnchor(`ws.tab.${tab.key}`)}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => ctx?.setActiveTab(tab.key)}
                className={cn(
                  '-mb-px flex h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-ring)]',
                  isActive
                    ? 'border-[var(--color-primary)] text-[var(--color-foreground)]'
                    : 'border-transparent text-[var(--color-muted-foreground)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-foreground)]'
                )}
              >
                <Icon size={16} className={cn('shrink-0', isActive ? 'text-[var(--color-primary)]' : 'text-[var(--color-muted-foreground)]')} aria-hidden="true" />
                {tab.label}
                {!!tab.badge && (
                  <span className="rounded-full bg-[var(--color-warning-bg)] px-1.5 py-0.5 text-xs font-medium tabular-nums text-[var(--color-warning)]">
                    {tab.badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>
      )}

      {hasBody && (
        <div className="p-5 space-y-4">
          {/* Dải số liệu rộng thì xuống dòng dưới, không ép tiêu đề + mô tả thành cột hẹp. */}
          <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-center">
            {(title || description) && (
              <div {...tourAnchor('ws.title')} className="min-w-0 lg:flex-1 lg:basis-80">
                {title && (
                  <h1 className="text-page-title">{title}</h1>
                )}
                {description && (
                  <p
                    className={cn(
                      'text-sm text-[var(--color-muted-foreground)] leading-relaxed max-w-2xl',
                      title && 'mt-1'
                    )}
                  >
                    {description}
                  </p>
                )}
              </div>
            )}

            {(ctx || stats?.length || actions) && (
              <div className={cn('flex min-w-0 flex-wrap items-center gap-3', !title && !description && 'lg:ml-auto lg:justify-end')}>
                {!!stats?.length && (
                  <dl id="tour-workspace-stats" {...tourAnchor('ws.stats')} className="custom-scrollbar flex max-w-full items-stretch divide-x divide-[var(--color-border)] overflow-x-auto rounded-card bg-[var(--color-muted)]">
                    {stats.map((stat, i) => {
                      const Icon = stat.icon
                      return (
                        <div key={stat.label} {...tourAnchor(`ws.stat.${i}`)} className="shrink-0 px-3 py-2 text-center sm:px-4">
                          <dd className="flex items-center justify-center gap-1.5 text-lg font-semibold tabular-nums text-[var(--color-foreground)]">
                            {Icon && <Icon size={15} className="text-[var(--color-primary)]" />}
                            {stat.value}
                          </dd>
                          <dt className="whitespace-nowrap text-eyebrow">
                            {stat.label}
                          </dt>
                        </div>
                      )
                    })}
                  </dl>
                )}
                {actions}
                {/* Nút do tab con gửi lên qua `WorkspaceHeaderActions` đáp xuống đây.
                    `:empty` để không sinh khoảng hở khi tab đó không gửi gì. */}
                {ctx && (
                  <div ref={setSlotEl} className="flex flex-wrap items-center gap-3 empty:hidden" />
                )}
              </div>
            )}
          </div>

          {children}
        </div>
      )}
    </section>
  )
}
