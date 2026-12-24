import { useMemo } from 'react'
import { Award, Building2 } from 'lucide-react'
import type { UnitClassificationOverview } from '../api/unitClassificationApi'
import StackedComposition from '@/components/charts/primitives/StackedComposition'
import BellCurveChart from '@/components/charts/BellCurveChart'
import BscFrameNote from '@/components/charts/BscFrameNote'
import { seriesColor } from '@/components/charts/chartPalette'
import { useTranslation } from 'react-i18next'
import { configTextColor } from '@/lib/configColor'

const fmt1 = (v?: number | null) => (v == null ? '-' : (Math.round(v * 10) / 10).toString())

/** Cách xem của nửa `unit`: bell curve của đợt/kỳ đang xét, hoặc tỉ trọng các mức qua các đợt. */
export type UnitClassificationView = 'bell' | 'trend'

/**
 * Xếp loại ĐƠN VỊ theo phân bố % xếp loại thành viên: badge + (bell curve | tỉ trọng qua các đợt)
 * + đơn vị con.
 *
 * <p>`part` chia đôi phần hiển thị vì hai nửa trả lời hai câu khác nhau: `unit` là xếp loại của
 * chính đơn vị đang xem, `children` là xếp loại của các đơn vị bên dưới. **Bỏ trống `part` mới là
 * hành vi đầy đủ** — tab Phân cấp cố ý gọi hai lần với hai giá trị để đặt mỗi nửa vào đúng khối
 * của nó, và React Query gộp chung một request nên không tốn thêm lượt gọi mạng.
 *
 * <p>`view` chọn một biểu đồ cho nửa `unit` thay vì xếp cả hai chồng lên nhau: một ô lưới trả lời
 * một câu hỏi. Bell curve là mặc định vì nó nói được cả "phân bố ra sao" lẫn "so với khung hạn
 * mức thì lệch đâu" — cùng biểu đồ với màn đánh giá kỳ.
 */
export default function UnitClassificationSection({ overview, part, view = 'bell' }: {
  overview?: UnitClassificationOverview
  part?: 'unit' | 'children'
  view?: UnitClassificationView
}) {
  const { t: tr } = useTranslation('analytics')
  const dist = overview?.distribution ?? []
  const cls = overview?.classification

  // Các mức xếp theo thứ tự thấp→cao (kỳ hiện tại), làm gốc cho thứ tự chuỗi của biểu đồ tỉ trọng.
  const curve = useMemo(
    () => [...(overview?.distribution ?? [])].reverse().map(d => ({ level: d.level, percent: d.percent, count: d.count, color: d.color })),
    [overview]
  )

  // Cơ cấu xếp loại qua các đợt. `percents` do backend chia sẵn nên đã cộng đúng 100 mỗi kỳ —
  // không bật `normalize`, chuẩn hoá thêm lần nữa chỉ làm tooltip hiện "% (%)".
  //
  // Thứ tự chuỗi lấy theo `curve` (thấp→cao) để mức tốt nhất nằm trên đỉnh: dải trên phình ra là
  // chất lượng đi lên, đọc được ngay mà không phải dò chú giải.
  const shareSeries = useMemo(() => {
    const seen = new Set<string>()
    const out = curve.map((d, i) => {
      seen.add(d.level)
      return { code: d.level, label: d.level, color: d.color || seriesColor(i) }
    })
    // Mức chỉ xuất hiện ở kỳ cũ (không còn trong phân bố kỳ hiện tại) vẫn phải có chỗ, nếu không
    // cột của kỳ đó hụt mất một phần mà không báo gì.
    ;(overview?.trend ?? []).forEach(t => Object.keys(t.percents ?? {}).forEach(lv => {
      if (!seen.has(lv)) { seen.add(lv); out.push({ code: lv, label: lv, color: seriesColor(out.length) }) }
    }))
    return out
  }, [curve, overview])

  const sharePoints = useMemo(
    () => (overview?.trend ?? []).map(t => ({ label: t.periodName, values: t.percents ?? {} })),
    [overview]
  )

  const showUnit = part !== 'children'
  const showChildren = part !== 'unit'

  // Nguồn của các con số: kỳ (số chốt kỳ) hoặc một đợt cụ thể. Phải nói ra, nếu không người xem
  // tưởng đang nhìn đợt mới nhất trong khi backend đã lùi về đợt gần nhất CÓ đánh giá.
  const scopeLabel = overview?.cycleName ? tr('UnitClassificationSection.cycle', { cycleName: overview.cycleName }) : overview?.currentPeriodName

  if (overview && overview.evaluatedMembers === 0) {
    return (
      <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-6 text-center text-sm text-slate-400 font-medium">
        {tr('UnitClassificationSection.noEvaluationYetToRateUnits')}
        {scopeLabel && <span className="block text-xs mt-1 text-slate-400">{tr('UnitClassificationSection.periodBeingReviewed')} {scopeLabel}</span>}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {showUnit && (
        <>
        {scopeLabel && (
          <p className="text-xs font-medium text-slate-400">
            {tr('UnitClassificationSection.figuresFor')} <span className="text-[var(--color-muted-foreground)]">{scopeLabel}</span>
          </p>
        )}
        {/* Badge xếp loại + biểu đồ đã chọn */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Badge lớn */}
          <div className="rounded-2xl border border-[var(--color-border)] p-5 flex flex-col items-center justify-center gap-2 text-center"
            style={{ backgroundColor: cls ? `${cls.color}14` : undefined }}>
            <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: cls ? `${cls.color}22` : '#94a3b822', color: cls?.color ?? '#94a3b8' }}>
              <Award size={26} />
            </div>
            <p className="text-xs font-medium text-slate-400">{tr('UnitClassificationSection.unitRating')}</p>
            <p className="text-2xl font-semibold" style={{ color: configTextColor(cls?.color) }}>{cls?.level ?? '-'}</p>
            <p className="text-xs font-medium text-slate-400">
              {overview?.evaluatedMembers ?? 0}/{overview?.totalMembers ?? 0} {tr('UnitClassificationSection.peopleEvaluated')}
              {overview?.currentPeriodName ? ` · ${overview.currentPeriodName}` : ''}
            </p>
            {overview?.appliedProfileName && (
              <p className="text-xs font-semibold text-[var(--color-primary)] mt-0.5">{tr('UnitClassificationSection.profile')} {overview.appliedProfileName}</p>
            )}
            {/* Số người từng mức — tooltip của biểu đồ cũng có, nhưng đứng cạnh badge đọc nhanh hơn. */}
            <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1">
              {dist.map(d => (
                <span key={d.level} className="inline-flex items-center gap-1 text-xs font-medium text-slate-500" title={`${d.level}: ${fmt1(d.percent)}%`}>
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} aria-hidden="true" />
                  {d.level} <b className="text-[var(--color-foreground)]">{d.count}</b>
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-[var(--color-border)] p-5 bg-[var(--color-card)] min-w-0">
            {view === 'trend' ? (
              <>
                <h4 className="text-sm font-semibold mb-1">{tr('UnitClassificationSection.ratingShareAcrossPeriods')}</h4>
                <p className="text-xs text-slate-500 font-medium mb-3">
                  {tr('UnitClassificationSection.eachPeriodIsExactly100Showing')}
                </p>
                {sharePoints.length > 1 ? (
                  <StackedComposition
                    yLabel={tr('UnitClassificationSection.share')}
                    series={shareSeries}
                    points={sharePoints}
                    variant="area"
                    unit="%"
                    height={260}
                    rotateLabels={sharePoints.length > 6}
                  />
                ) : (
                  <p className="py-12 text-center text-sm text-slate-400 font-medium">{tr('UnitClassificationSection.atLeast2PeriodsAreNeeded')}</p>
                )}
              </>
            ) : (
              <>
                <h4 className="text-sm font-semibold mb-1">
                  Bell curve
                  {overview?.bellCurve?.configured && overview.bellCurve.profileName ? tr('UnitClassificationSection.profile2', { profileName: overview.bellCurve.profileName }) : ''}
                  {overview?.bellCurve?.configured ? ` · dung sai ±${overview.bellCurve.tolerance}%` : ''}
                </h4>
                <p className="text-xs text-slate-500 font-medium mb-3">
                  {tr('UnitClassificationSection.actualDistributionByLevelNextTo')}
                </p>
                {overview?.bellCurve ? (
                  <>
                    <BscFrameNote curve={overview.bellCurve} className="mb-2" />
                    <BellCurveChart curve={overview.bellCurve} height={240} compact />
                  </>
                ) : (
                  <p className="py-12 text-center text-sm text-slate-400 font-medium">{tr('UnitClassificationSection.noPeriodToDrawTheDistribution')}</p>
                )}
              </>
            )}
          </div>
        </div>
        </>
      )}

      {/* Xếp loại nhanh các đơn vị con */}
      {showChildren && (overview?.children?.length ?? 0) > 0 && (
        <div className="rounded-2xl border border-[var(--color-border)] p-5 bg-[var(--color-card)]">
          <h4 className="text-sm font-semibold flex items-center gap-2 mb-4">
            <Building2 size={16} className="text-[var(--color-primary)]" /> {tr('UnitClassificationSection.childUnitRatings')}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {overview!.children.map(c => (
              <div key={c.orgUnitId} className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[var(--color-foreground)] truncate">{c.orgUnitName}</p>
                  <p className="text-xs font-medium text-slate-400">
                    {c.evaluatedMembers} {tr('UnitClassificationSection.evaluators')}
                    {c.appliedProfileName ? ` · ${c.appliedProfileName}` : ''}
                  </p>
                </div>
                {c.classification ? (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-lg shrink-0"
                    style={{ backgroundColor: `${c.color}1f`, color: c.color ?? '#64748b' }}>{c.classification}</span>
                ) : (
                  <span className="text-xs font-semibold text-slate-300 shrink-0">-</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
