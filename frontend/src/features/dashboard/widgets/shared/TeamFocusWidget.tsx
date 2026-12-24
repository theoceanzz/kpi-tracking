import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ExternalLink, Loader2, Search, ShieldCheck, TriangleAlert, UserRoundSearch } from 'lucide-react'
import { cn, formatDate } from '@/lib/utils'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { WidgetShell } from '../../components/WidgetShell'
import { useDashboardFilter } from '../../context/DashboardFilterContext'
import { orgUnitKpiApi, type MemberRiskRow } from '../../api/orgUnitKpiApi'
import { PRIORITY_META, PRIORITY_ORDER, countByPriority, type Priority, type PriorityFilter } from './priority'
import { PriorityChip, PriorityTabs, ShowMoreButton } from './PriorityParts'
import { Button } from '@/components/ui/button'
import { useTranslation } from 'react-i18next'
import i18n from 'i18next'

const PAGE_SIZE = 5
const ALL_UNITS = '__ALL__'
/*
  Xếp hạng, đếm theo mức và lọc đều làm ở client nên phải lấy trọn danh sách trong một lần —
  phân trang phía server sẽ khiến các con số trên thẻ lọc chỉ đúng cho trang hiện tại.
*/
const FETCH_SIZE = 200

interface FocusRow extends MemberRiskRow {
  priority: Priority
  /** Một câu nói rõ vấn đề, cố tình KHÔNG nhắc lại các con số đã hiện ở cột chỉ số. */
  reason: string
}

/**
 * Xếp một thành viên vào mức ưu tiên, hoặc `null` nếu người đó đang ổn.
 *
 * <p>`overdueCount` của API là số chỉ tiêu TRỄ HẠN: đã quá hạn mà chưa nộp, hoặc bài nộp cuối
 * rơi sau hạn — cùng nghĩa "quá hạn" với hồ sơ hiệu suất của nhân viên. Người chưa tới hạn mà
 * chưa nộp gì thì không trễ, chỉ lộ ra ở tiến độ bằng 0, nên hai tín hiệu phải xét cùng nhau.
 */
function classify(r: MemberRiskRow): FocusRow | null {
  if (r.totalKpis <= 0) return null
  const late = r.overdueCount > 0
  const p = r.avgProgress
  const mostlyLate = r.overdueRate >= 50

  const build = (priority: Priority, reason: string): FocusRow => ({ ...r, priority, reason })

  if (p <= 0 && !late) return build('URGENT', i18n.t('dashboard:TeamFocusWidget.noResultsRecordedInTheSelected'))
  if (mostlyLate) return build('URGENT', i18n.t('dashboard:TeamFocusWidget.mostKpisAreSubmittedAfterThe'))
  if (late && p < 50) return build('URGENT', i18n.t('dashboard:TeamFocusWidget.bothLateAndBehindOnProgress'))
  if (p < 30) return build('URGENT', i18n.t('dashboard:TeamFocusWidget.progressHasAlmostStalledWhileThe'))
  if (late) return build('REVIEW', i18n.t('dashboard:TeamFocusWidget.someKpisWereSubmittedLateTighten'))
  if (p < 60) return build('REVIEW', i18n.t('dashboard:TeamFocusWidget.progressIsStillQuiteFarFrom'))
  if (p < 80) return build('MONITOR', i18n.t('dashboard:TeamFocusWidget.progressIsALittleSlowNo'))
  return null
}

/**
 * "Nhân sự cần can thiệp" — người quản lý nhìn đúng những ai đang có vấn đề trong đợt/kỳ đang
 * chọn, xếp theo mức ưu tiên.
 *
 * <p>Khác với widget "Rủi ro thành viên" (bảng đầy đủ, xếp theo cột, ai cũng có mặt), widget này
 * chỉ giữ lại người CÓ vấn đề và nói thẳng vấn đề đó là gì. Mỗi người đúng một dòng, mỗi con số
 * xuất hiện đúng một lần: câu chẩn đoán không lặp lại số ở cột chỉ số, và chi tiết từng chỉ tiêu
 * trễ nằm trong phần bung ra chứ không nhồi vào dòng tổng.
 *
 * <p>Bộ lọc đợt/kỳ của trang chủ lái cả bảng lẫn phần chi tiết bung ra, nên hai bên luôn khớp số.
 */
export function TeamFocusWidget() {
  const { t } = useTranslation('dashboard')
  const { from, to, periodId, periodIdTo } = useDashboardFilter('unit')
  const [filter, setFilter] = useState<PriorityFilter>('ALL')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [unitId, setUnitId] = useState<string | undefined>(undefined)
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard', 'team-focus', from, to, periodId, periodIdTo, unitId],
    queryFn: () => orgUnitKpiApi.getMemberRisks({
      from, to, periodId, periodIdTo,
      filterOrgUnitId: unitId,
      page: 0, size: FETCH_SIZE, sortBy: 'progress', sortDir: 'asc',
      // Kể cả KPI thuộc key result: widget này nói về NGƯỜI, mà vấn đề của một người thì không
      // phân biệt KPI đó nằm dưới mục tiêu hay đứng riêng (tổ chức bật OKR sẽ rỗng nếu bỏ qua).
      everyKpi: true,
    }),
    placeholderData: prev => prev,
  })

  const members = useMemo(() => data?.content ?? [], [data])
  const rows = useMemo(
    () => members
      .map(classify)
      .filter((r): r is FocusRow => r !== null)
      .sort((a, b) =>
        PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
        b.overdueCount - a.overdueCount ||
        a.avgProgress - b.avgProgress,
      ),
    [members],
  )

  const counts = useMemo(() => countByPriority(rows), [rows])
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter(r => {
      if (filter !== 'ALL' && r.priority !== filter) return false
      if (!q) return true
      return r.fullName.toLowerCase().includes(q)
        || (r.orgUnitName ?? '').toLowerCase().includes(q)
        || r.reason.toLowerCase().includes(q)
    })
  }, [rows, filter, search])
  const shown = filtered.slice(0, visible)
  const healthy = members.length - rows.length
  const units = data?.availableOrgUnits ?? []

  const changeFilter = (v: PriorityFilter) => { setFilter(v); setVisible(PAGE_SIZE) }

  return (
    <WidgetShell
      title={t('TeamFocusWidget.peopleNeedingIntervention')}
      icon={<TriangleAlert size={17} />}
      isLoading={isLoading && !data}
      error={error}
      onRetry={() => refetch()}
      actions={
        <>
          {units.length > 0 && (
            <Select
              value={unitId ?? ALL_UNITS}
              onValueChange={v => { setUnitId(v === ALL_UNITS ? undefined : v); setVisible(PAGE_SIZE) }}
            >
              <SelectTrigger className="h-8 w-auto min-w-0 max-w-[16rem] gap-1 bg-[var(--color-muted)] border-[var(--color-border)] rounded-control text-caption">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_UNITS}>{t('TeamFocusWidget.allUnits')}</SelectItem>
                {units.map(u => (
                  // `code` chính là id đơn vị; tiền tố gạch cho thấy bậc trong cây, giống bảng bên Phân tích
                  <SelectItem key={u.code} value={u.code}>{'-'.repeat(u.depth ?? 0)}{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Link
            to="/performance?section=submissions-org-unit"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control bg-[var(--color-primary)] px-3 text-[13px] font-medium text-[var(--color-primary-foreground)] transition-colors hover:bg-[var(--color-primary-hover)]"
          >
            {t('TeamFocusWidget.approvalCenter')} <ExternalLink size={11} aria-hidden="true" />
          </Link>
        </>
      }
    >
      <div className="flex-1 min-h-0 flex flex-col gap-3">
        <PriorityTabs counts={counts} total={rows.length} value={filter} onChange={changeFilter} />

        <div className="relative shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-subtle-foreground)]" size={14} aria-hidden="true" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setVisible(PAGE_SIZE) }}
            placeholder={t('TeamFocusWidget.searchPeopleUnitsReasons')}
            aria-label={t('TeamFocusWidget.searchTheListOfPeopleNeeding')}
            className="w-full h-9 pl-9 pr-3 rounded-card bg-[var(--color-muted)] border border-[var(--color-border)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-ring)] outline-none text-xs font-semibold transition-all"
          />
        </div>

        {shown.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-8 gap-3">
            <div className="w-12 h-12 rounded-full bg-[var(--color-success-bg)] border border-[var(--color-success-border)] flex items-center justify-center text-[var(--color-success)]">
              <ShieldCheck size={24} aria-hidden="true" />
            </div>
            <p className="text-sm text-[var(--color-muted-foreground)] max-w-xs leading-relaxed">
              {members.length === 0
                ? t('TeamFocusWidget.noOneHasBeenAssignedKpis')
                : rows.length === 0
                  ? t('TeamFocusWidget.everyoneInYourScopeIsOn')
                  : search.trim()
                    ? t('TeamFocusWidget.noOneMatchesTheSearchKeyword')
                    : t('TeamFocusWidget.noOneAtThisPriorityLevel')}
            </p>
          </div>
        ) : (
          <>
            <ul className="flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-2 -mx-0.5 px-0.5">
              {shown.map(r => (
                <FocusRowItem
                  key={r.userId}
                  row={r}
                  periodId={periodId}
                  periodIdTo={periodIdTo}
                  expanded={expanded === r.userId}
                  onToggle={() => setExpanded(prev => (prev === r.userId ? null : r.userId))}
                />
              ))}
            </ul>
            <ShowMoreButton
              hidden={filtered.length - shown.length}
              expanded={visible > PAGE_SIZE}
              onMore={() => setVisible(v => v + PAGE_SIZE)}
              onLess={() => setVisible(PAGE_SIZE)}
            />
          </>
        )}

        {/* Mẫu số của bức tranh: bao nhiêu người KHÔNG nằm trong danh sách trên */}
        {members.length > 0 && (
          <p className="text-eyebrow shrink-0 text-center">
            {healthy} / {members.length} {t('TeamFocusWidget.peopleOnTrack')}
          </p>
        )}
      </div>
    </WidgetShell>
  )
}

function FocusRowItem({ row, periodId, periodIdTo, expanded, onToggle }: {
  row: FocusRow
  periodId?: string
  periodIdTo?: string
  expanded: boolean
  onToggle: () => void
}) {
  const { t } = useTranslation('dashboard')
  const meta = PRIORITY_META()[row.priority]

  return (
    <li className="relative rounded-card border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden">
      <span className={cn('absolute left-0 top-3 bottom-3 w-1 rounded-full', meta.bar)} aria-hidden="true" />

      <div className="flex items-center gap-3 p-3 pl-4">
        {/* Bấm thẳng vào người là sang hồ sơ hiệu suất — không phải bung chi tiết rồi cuộn qua cả
            danh sách chỉ tiêu trễ để tìm đường dẫn ở cuối. Nút mũi tên bên phải vẫn chỉ bung chi tiết. */}
        <Link
          to={`/employees/${row.userId}/performance`}
          title={t('TeamFocusWidget.viewPerformanceProfile')}
          className="group flex min-w-0 flex-1 items-center gap-3 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
        >
        {row.avatarUrl
          ? <img src={row.avatarUrl} alt="" className="w-9 h-9 rounded-full object-cover shrink-0" />
          : (
            <div className="w-9 h-9 rounded-full bg-[var(--color-muted)] flex items-center justify-center text-xs font-semibold text-[var(--color-muted-foreground)] shrink-0" aria-hidden="true">
              {row.fullName.charAt(0).toUpperCase()}
            </div>
          )}

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <PriorityChip priority={row.priority} />
            <p className="text-sm font-medium text-[var(--color-foreground)] truncate group-hover:text-[var(--color-primary)] group-hover:underline">{row.fullName}</p>
            <span className="text-eyebrow truncate">
              · {row.orgUnitName || t('TeamFocusWidget.noUnitAssigned')}
            </span>
          </div>

          <p className="text-caption leading-snug">{row.reason}</p>

          <div className="h-1 w-full max-w-[220px] bg-[var(--color-muted)] rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all duration-700 motion-reduce:transition-none', meta.bar)}
              style={{ width: `${Math.max(0, Math.min(100, row.avgProgress))}%` }}
            />
          </div>
        </div>
        </Link>

        <div className="hidden sm:flex items-center gap-5 shrink-0 border-l border-[var(--color-border)] pl-4">
          <Metric label={t('TeamFocusWidget.avgProgress')} value={`${row.avgProgress.toFixed(1)}%`} />
          <Metric label={t('TeamFocusWidget.overdue')} value={`${row.overdueCount}/${row.totalKpis}`} highlight={row.overdueCount > 0} />
        </div>

        <Button variant="ghost" size="icon" className="shrink-0" onClick={onToggle} aria-expanded={expanded} aria-label={t('TeamFocusWidget.detailsFor', { fullName: row.fullName })}>
          <ChevronDown aria-hidden="true" className={cn('transition-transform', expanded && 'rotate-180')} />
        </Button>
      </div>

      {/* Trên màn hẹp hai chỉ số xuống dòng riêng thay vì bị cắt mất */}
      <div className="sm:hidden flex items-center gap-5 px-4 pb-3 pl-4">
        <Metric label={t('TeamFocusWidget.avgProgress')} value={`${row.avgProgress.toFixed(1)}%`} />
        <Metric label={t('TeamFocusWidget.overdue')} value={`${row.overdueCount}/${row.totalKpis}`} highlight={row.overdueCount > 0} />
      </div>

      {expanded && <OverdueDetail row={row} periodId={periodId} periodIdTo={periodIdTo} />}
    </li>
  )
}

function Metric({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="text-center">
      <p className="text-eyebrow">{label}</p>
      <p className={cn(
        'text-sm font-semibold tabular-nums mt-0.5',
        highlight ? 'text-[var(--color-error)]' : 'text-[var(--color-foreground)]',
      )}>
        {value}
      </p>
    </div>
  )
}

/** Đúng những chỉ tiêu làm nên con số "trễ hạn" của dòng trên (quá hạn chưa nộp hoặc nộp sau hạn). */
function OverdueDetail({ row, periodId, periodIdTo }: { row: FocusRow; periodId?: string; periodIdTo?: string }) {
  const { t } = useTranslation('dashboard')
  const { data, isFetching } = useQuery({
    queryKey: ['dashboard', 'team-focus', 'overdue', row.userId, periodId, periodIdTo],
    queryFn: () => orgUnitKpiApi.getMemberOverdueKpis(row.userId, { periodId, periodIdTo, everyKpi: true }),
  })
  const kpis = data ?? []

  return (
    <div className="mx-3 mb-3 ml-4 rounded-card border border-[var(--color-border)] bg-[var(--color-muted)] p-3 space-y-2">
      {isFetching ? (
        <p className="text-caption flex items-center gap-2">
          <Loader2 size={12} className="animate-spin" aria-hidden="true" /> {t('TeamFocusWidget.loadingDetails')}
        </p>
      ) : kpis.length === 0 ? (
        <p className="text-caption">
          {t('TeamFocusWidget.noKpisSubmittedLateTheProblem')}
        </p>
      ) : (
        <ul className="space-y-1.5">
          {kpis.map(k => {
            const last = k.submissions[k.submissions.length - 1]
            return (
              <li key={k.kpiId} className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-medium text-[var(--color-foreground)] truncate">{k.kpiName}</span>
                <span className="text-caption whitespace-nowrap tabular-nums">
                  {t('TeamFocusWidget.due')} {formatDate(k.deadline)}
                  {last?.submittedAt ? t('TeamFocusWidget.submitted', { submittedAt: formatDate(last.submittedAt) }) : t('TeamFocusWidget.notSubmitted')}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      <Link
        to={`/employees/${row.userId}/performance`}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-primary)] hover:underline"
      >
        <UserRoundSearch size={12} aria-hidden="true" /> {t('TeamFocusWidget.viewPerformanceProfile')}
      </Link>
    </div>
  )
}
