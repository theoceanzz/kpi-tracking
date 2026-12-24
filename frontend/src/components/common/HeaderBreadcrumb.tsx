import { useLocation, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { navItems, type NavItem } from '@/config/navigation'
import { useNavLabels } from '@/features/organization/hooks/useNavLabels'
import { Button } from '@/components/ui/button'
import { useTranslation } from 'react-i18next'
import { useTourStore } from '@/store/tourStore'

/** Mục nav sở hữu trang gộp đang mở (trang có `sections` và path khớp route hiện tại). */
function findSectionOwner(pathname: string, items: NavItem[] = navItems()): NavItem | undefined {
  for (const item of items) {
    if (item.sections && item.path === pathname) return item
    const found = item.children ? findSectionOwner(pathname, item.children) : undefined
    if (found) return found
  }
  return undefined
}

/**
 * Đường dẫn phân cấp của các trang gộp, đặt trên thanh header.
 *
 * Tên lấy từ cây điều hướng, còn mục nào ĐANG mở thì theo khung trang báo lên
 * (`SettingsSectionLayout` → `useTourScope`), không tự đọc `?section=`: mục bị tắt theo tổ
 * chức hoặc thiếu quyền thì trang lùi về lưới thẻ, đọc URL sẽ vẫn ghi tên một mục không mở.
 *
 * Không có mục nào đang mở (đang ở màn hình lưới thẻ) thì không hiện gì.
 */
export default function HeaderBreadcrumb() {
  const { t } = useTranslation('shared')
  const location = useLocation()
  const [, setSearchParams] = useSearchParams()
  const scope = useTourStore(s => s.scope)
  const { labelOf } = useNavLabels()

  const owner = findSectionOwner(location.pathname)
  const active = scope.navId === owner?.id ? owner?.sections?.find(s => s.id === scope.sectionId) : undefined

  if (!owner || !active) return null

  const goBack = () =>
    setSearchParams(prev => {
      const p = new URLSearchParams(prev)
      p.delete('section')
      return p
    }, { replace: true })

  return (
    <div className="flex items-center gap-1 min-w-0">
      <Button variant="ghost" size="icon" className="shrink-0" onClick={goBack} aria-label={t('HeaderBreadcrumb.backTo', { owner: labelOf(owner) })} title={t('HeaderBreadcrumb.backTo', { owner: labelOf(owner) })}>
        <ArrowLeft aria-hidden="true" />
      </Button>

      <nav aria-label={t('HeaderBreadcrumb.breadcrumb')} className="hidden min-w-0 items-center gap-1.5 text-[13px] sm:flex">
        <Button variant="ghost" className="shrink-0" onClick={goBack}>
          {labelOf(owner)}
        </Button>
        {active.group && (
          <>
            <ChevronRight size={14} className="shrink-0 text-[var(--color-subtle-foreground)]" aria-hidden="true" />
            <span className="shrink-0 text-[var(--color-muted-foreground)]">{active.group}</span>
          </>
        )}
        <ChevronRight size={14} className="shrink-0 text-[var(--color-subtle-foreground)]" aria-hidden="true" />
        <span className="truncate font-medium text-[var(--color-foreground)]">{labelOf(active)}</span>
      </nav>
    </div>
  )
}
