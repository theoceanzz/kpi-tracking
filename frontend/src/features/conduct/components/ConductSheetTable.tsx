import { LocaleNumberInput } from '@/components/ui/number-input'
import { Fragment } from 'react'
import { Save, Loader2, Info, Lock, FileSpreadsheet } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { conductLockMessage, type ConductItem, type ConductScoreInput, type ConductSheet } from '../api/conductApi'
import { groupConductItems, groupLetter, groupScore } from '../utils/conductGroups'
import ConductLevelGuide from './ConductLevelGuide'
import { exportConductSheetToExcel } from '../utils/conductSheetExport'
import EvidenceAttachments from '@/features/evidence/EvidenceAttachments'
import { evidenceKey } from '@/features/evidence/evidenceApi'
import { CONDUCT_MIN_SCORE, EMPTY_DRAFT, fmt, num, useConductDraft, weighted } from '../hooks/useConductDraft'
import { Button } from '@/components/ui/button'
import { useTranslation } from 'react-i18next'
import { tourAnchor } from '@/components/common/tours/anchors'

/**
 * Phiếu "Đánh giá xếp loại hành vi theo triết lý giáo dục", dựng đúng theo bảng giấy:
 * mỗi tiêu chí một dòng, hai phía chấm (CBNV tự đánh giá / CBQLTT), và hai cột cuối là
 * điểm ĐÃ TÍNH TRỌNG SỐ. Hàng chân bảng cộng lại thành điểm hạnh kiểm của đợt/kỳ.
 *
 * Bảng rộng nên cuộn ngang TRONG khung của nó (`overflow-x-auto`) — trang không bao giờ
 * bị đẩy ngang theo.
 */

export default function ConductSheetTable({
  sheet,
  onSaveSelf,
  onSaveManager,
  isSavingSelf,
  isSavingManager,
}: {
  sheet: ConductSheet
  onSaveSelf: (items: ConductScoreInput[]) => void
  onSaveManager: (payload: { items: ConductScoreInput[]; comment?: string | null }) => void
  isSavingSelf?: boolean
  isSavingManager?: boolean
}) {
  const { t } = useTranslation('conduct')
  const { draft, set, comment, setComment, totals, totalWeight, collect, exportRows } =
    useConductDraft(sheet)

  const max = sheet.maxScore
  // Thang chạy min..max (1–5 mặc định) cho khớp ma trận xếp loại; bản server cũ chưa trả thì rơi về 1.
  const min = sheet.minScore ?? CONDUCT_MIN_SCORE

  const handleExport = async () => {
    try {
      await exportConductSheetToExcel(sheet, exportRows(), totals, comment)
    } catch {
      toast.error(t('ConductSheetTable.couldNotExportTheConductForm'))
    }
  }

  const scoreInputCls = (editable: boolean, tone: 'self' | 'manager') =>
    cn(
      'w-20 px-2 py-2 rounded-card text-center text-sm font-semibold outline-none transition-all',
      !editable
        ? 'bg-[var(--color-muted)] border border-[var(--color-border)] text-[var(--color-muted-foreground)] cursor-not-allowed'
        : tone === 'self'
          ? 'bg-[var(--color-info-bg)] border border-[var(--color-info-border)] text-[var(--color-info)] focus:ring-2 focus:ring-[var(--color-info-solid)]'
          : 'bg-[var(--color-primary-soft)] border border-[var(--color-border)] text-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-ring)]'
    )

  const textAreaCls = (editable: boolean) =>
    cn(
      'w-full min-h-[64px] px-3 py-2 rounded-card text-xs font-medium leading-relaxed outline-none transition-all resize-y',
      editable
        ? 'bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-foreground)] focus:ring-2 focus:ring-[var(--color-ring)]'
        : 'bg-[var(--color-muted)] border border-[var(--color-border)] text-[var(--color-muted-foreground)] cursor-not-allowed'
    )

  const th = 'text-eyebrow px-3 py-2 border border-[var(--color-border)] text-center align-middle'

  /** Một dòng tiêu chí. Phiếu chia nhóm: số thứ tự dạng 1.2 và cột tỷ trọng là % TRONG nhóm. */
  const renderRow = (item: ConductItem, label: string, shownWeight: number) => {
    const d = draft[item.position] ?? EMPTY_DRAFT
    const selfW = weighted(num(d.selfScore), item.weight)
    const mgrW = weighted(num(d.managerScore), item.weight)
    return (
      <tr key={item.position} className="border-b border-[var(--color-border)] align-top">
        <td className="px-3 py-4 text-center text-sm font-semibold text-[var(--color-muted-foreground)]">{label}</td>
        <td className="px-3 py-4">
          <p className="text-sm font-semibold text-[var(--color-foreground)]">{item.name}</p>
          {item.description && (
            // Mô tả lưu nhiều dòng, mỗi dòng là một biểu hiện — giữ nguyên xuống dòng
            // thay vì gộp thành một đoạn văn khó đọc.
            <ul className="mt-1.5 space-y-1">
              {item.description.split('\n').filter(Boolean).map((line, i) => (
                <li key={i} className="text-caption leading-relaxed pl-3 relative">
                  <span className="absolute left-0">-</span>
                  {line.trim()}
                </li>
              ))}
            </ul>
          )}
          <ConductLevelGuide levels={item.levelDescriptions} min={min} max={max}
            selfScore={num(d.selfScore)} managerScore={num(d.managerScore)} />
        </td>
        <td className="px-3 py-4 text-center text-sm font-semibold text-[var(--color-foreground)]">
          {fmt(shownWeight)}%
        </td>

        <td className="px-3 py-4 text-center">
          <LocaleNumberInput
            type="number"
            min={min}
            max={max}
            step={0.5}
            value={d.selfScore}
            onChange={e => set(item.position, { selfScore: e.target.value })}
            onWheel={e => e.currentTarget.blur()}
            disabled={!sheet.canScoreSelf}
            placeholder="—"
            className={scoreInputCls(sheet.canScoreSelf, 'self')}
          />
        </td>
        <td className="px-3 py-4">
          <textarea
            value={d.selfEvidence}
            onChange={e => set(item.position, { selfEvidence: e.target.value })}
            disabled={!sheet.canScoreSelf}
            placeholder={sheet.canScoreSelf ? t('ConductSheetTable.giveSpecificEvidence') : ''}
            className={textAreaCls(sheet.canScoreSelf)}
          />
        </td>

        <td className="px-3 py-4 text-center">
          <LocaleNumberInput
            type="number"
            min={min}
            max={max}
            step={0.5}
            value={d.managerScore}
            onChange={e => set(item.position, { managerScore: e.target.value })}
            onWheel={e => e.currentTarget.blur()}
            disabled={!sheet.canScoreManager}
            placeholder="—"
            className={scoreInputCls(sheet.canScoreManager, 'manager')}
          />
        </td>
        <td className="px-3 py-4">
          <textarea
            value={d.managerComment}
            onChange={e => set(item.position, { managerComment: e.target.value })}
            disabled={!sheet.canScoreManager}
            placeholder={sheet.canScoreManager ? t('ConductSheetTable.managersComments2') : ''}
            className={textAreaCls(sheet.canScoreManager)}
          />
        </td>

        <td className="px-3 py-4 text-center text-sm font-semibold text-[var(--color-info)]">
          {fmt(selfW)}
        </td>
        <td className="px-3 py-4 text-center text-sm font-semibold text-[var(--color-primary)]">
          {fmt(mgrW)}
        </td>
      </tr>
    )
  }

  const groups = groupConductItems(sheet.items)
  const scoreOf = (side: 'self' | 'manager') => (i: ConductItem) => {
    const d = draft[i.position] ?? EMPTY_DRAFT
    return num(side === 'self' ? d.selfScore : d.managerScore)
  }
  const contribution = (items: ConductItem[], side: 'self' | 'manager') => {
    let sum = 0
    let any = false
    for (const i of items) {
      const w = weighted(scoreOf(side)(i), i.weight)
      if (w != null) { sum += w; any = true }
    }
    return any ? Math.round(sum * 100) / 100 : null
  }


  return (
    <div {...tourAnchor('myconduct.sheet')} className="space-y-4">
      {sheet.locked && (
        <div className="flex items-start gap-3 p-4 rounded-card bg-[var(--color-muted)] border border-[var(--color-border)]">
          <Lock size={16} className="text-[var(--color-muted-foreground)] shrink-0" />
          <p className="text-caption">{conductLockMessage(sheet)}</p>
        </div>
      )}

      {Math.abs(totalWeight - 100) > 0.01 && (
        <div className="flex items-start gap-3 p-4 rounded-card bg-[var(--color-warning-bg)] border border-[var(--color-warning-border)]">
          <Info size={16} className="text-[var(--color-warning)] shrink-0 mt-0.5" />
          <p className="text-xs font-medium text-[var(--color-warning)]">
            {t('ConductSheetTable.theCriteriaSetsTotalWeightIs')} {fmt(totalWeight)}{t('ConductSheetTable.not100TheTotalScoreWill')} {fmt(max)}{t('ConductSheetTable.pleaseAdjustItInTheConduct')}
          </p>
        </div>
      )}

      <div id="tour-conduct-sheet" className="rounded-widget border border-[var(--color-border)] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] border-collapse">
            <thead>
              <tr className="bg-[var(--color-muted)]">
                <th className={cn(th, 'w-12')} rowSpan={2}>{t('ConductSheetTable.rowNo')}</th>
                <th className={cn(th, 'w-[280px] text-left')} rowSpan={2}>
                  {t('ConductSheetTable.qualitativeCriteria')}
                  <span className="block text-xs font-medium text-[var(--color-muted-foreground)]">
                    {t('ConductSheetTable.attitudeBehavior')}
                  </span>
                </th>
                <th className={cn(th, 'w-20')} rowSpan={2}>{t('ConductSheetTable.weight')}</th>
                <th className={th} colSpan={2}>{t('ConductSheetTable.conductRatingScore')}{fmt(min)}–{fmt(max)})</th>
                <th className={th} colSpan={2}>{t('ConductSheetTable.conductRatingScore')}{fmt(min)}–{fmt(max)})</th>
                <th className={th} colSpan={2}>
                  {t('ConductSheetTable.weightedRatingScore')}
                </th>
              </tr>
              <tr className="bg-[var(--color-muted)]">
                <th className={cn(th, 'w-24')}>{t('ConductSheetTable.selfAssessedByStaffLecturer')}</th>
                <th className={cn(th, 'w-[220px]')}>{t('ConductSheetTable.evidence')}</th>
                <th className={cn(th, 'w-24')}>{t('ConductSheetTable.assessedByTheDirectManager')}</th>
                <th className={cn(th, 'w-[220px]')}>{t('ConductSheetTable.managersComments')}</th>
                <th className={cn(th, 'w-24')}>{t('ConductSheetTable.byTheStaffLecturersAssessmentLevel')}</th>
                <th className={cn(th, 'w-24')}>{t('ConductSheetTable.byTheDirectManagersAssessmentLevel')}</th>
              </tr>
            </thead>

            <tbody className="bg-[var(--color-card)]">
              {groups
                ? groups.map((g, gi) => (
                    <Fragment key={g.key}>
                      <tr className="bg-[var(--color-info-bg)] border-b border-[var(--color-border)]">
                        <td className="px-3 py-2.5 text-center text-sm font-semibold text-[var(--color-info)]">{gi + 1}</td>
                        <td colSpan={8} className="px-3 py-2.5 text-sm font-semibold text-[var(--color-foreground)]">
                          {g.name} <span className="text-[var(--color-info)]">— {fmt(g.weight)}%</span>
                        </td>
                      </tr>
                      {g.items.map((item, ii) => renderRow(item, `${gi + 1}.${ii + 1}`, item.weightInGroup ?? item.weight))}
                      {/* Dòng "Total" của nhóm: điểm nhóm trên thang chấm ở hai cột điểm, phần đóng góp vào
                          tổng (điểm nhóm × % nhóm) ở hai cột đã tính trọng số. */}
                      <tr className="bg-[var(--color-muted)] border-b border-[var(--color-border-strong)]">
                        <td colSpan={2} className="px-3 py-2.5 text-right text-sm font-semibold text-[var(--color-foreground)]">
                          {t('ConductSheetTable.groupTotal', { name: g.name, letter: groupLetter(gi) })}
                        </td>
                        <td className="px-3 py-2.5 text-center text-sm font-semibold">100%</td>
                        <td className="px-3 py-2.5 text-center text-sm font-semibold text-[var(--color-info)]">{fmt(groupScore(g.items, scoreOf('self')))}</td>
                        <td />
                        <td className="px-3 py-2.5 text-center text-sm font-semibold text-[var(--color-primary)]">{fmt(groupScore(g.items, scoreOf('manager')))}</td>
                        <td />
                        <td className="px-3 py-2.5 text-center text-sm font-semibold text-[var(--color-info)]">{fmt(contribution(g.items, 'self'))}</td>
                        <td className="px-3 py-2.5 text-center text-sm font-semibold text-[var(--color-primary)]">{fmt(contribution(g.items, 'manager'))}</td>
                      </tr>
                    </Fragment>
                  ))
                : sheet.items.map((item, idx) => renderRow(item, String(idx + 1), item.weight))}
            </tbody>

            <tfoot>
              <tr className="bg-[#1e3a6d] text-white">
                <td colSpan={7} className="px-4 py-3 text-right text-sm font-medium">
                  {groups && (
                    <span className="mr-2 text-white/70">
                      {groups.map((g, gi) => `${groupLetter(gi)}×${fmt(g.weight)}%`).join(' + ')} =
                    </span>
                  )}
                  {t('ConductSheetTable.weightedConductScoreScale')} {fmt(max)}):
                </td>
                <td className="px-3 py-3 text-center text-base font-semibold">{fmt(totals.self)}</td>
                <td className="px-3 py-3 text-center text-base font-semibold">{fmt(totals.manager)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {sheet.canScoreManager && (
        <div className="space-y-2">
          <p className="text-eyebrow">{t('ConductSheetTable.managersGeneralComments')}</p>
          <textarea
            value={comment}
            onChange={e => setComment(e.target.value)}
            placeholder={t('ConductSheetTable.generalCommentsForTheWholeForm')}
            className="w-full min-h-[80px] px-4 py-3 rounded-card text-sm font-medium bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-foreground)] outline-none focus:ring-2 focus:ring-[var(--color-ring)] resize-y"
          />
        </div>
      )}

      {/* Tệp bằng chứng cho cả phiếu (ngoài ô dẫn chứng bằng chữ ở từng tiêu chí). Khoá theo
          (phạm vi, đợt/kỳ, người) nên nhân viên và quản lý cùng nhìn một danh sách. */}
      {(sheet.kpiPeriodId || sheet.kpiCycleId) && (
        <EvidenceAttachments
          target={evidenceKey.conduct(sheet.scope, (sheet.scope === 'CYCLE' ? sheet.kpiCycleId : sheet.kpiPeriodId) as string, sheet.userId)}
          readOnly={!!sheet.locked || (!sheet.canScoreSelf && !sheet.canScoreManager)}
          title={t('ConductSheetTable.conductEvidence')}
        />
      )}

      <div id="tour-conduct-sheet-actions" className="flex flex-wrap items-center justify-end gap-3">
        <Button {...tourAnchor('myconduct.export')} variant="outline" className="mr-auto" onClick={handleExport}>
          <FileSpreadsheet aria-hidden="true" /> {t('ConductSheetTable.exportExcel')}
        </Button>
        {sheet.canScoreSelf && (
          <Button {...tourAnchor('myconduct.save-self')} onClick={() => onSaveSelf(collect('self'))} disabled={isSavingSelf}>
            {isSavingSelf ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Save aria-hidden="true" />}
            {t('ConductSheetTable.saveSelfAssessment')}
          </Button>
        )}
        {sheet.canScoreManager && (
          <Button onClick={() => onSaveManager({ items: collect('manager'), comment })} disabled={isSavingManager}>
            {isSavingManager ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Save aria-hidden="true" />}
            {t('ConductSheetTable.saveManagerScore')}
          </Button>
        )}
        {!sheet.canScoreSelf && !sheet.canScoreManager && !sheet.locked && (
          <p className="text-caption">{t('ConductSheetTable.youOnlyHavePermissionToView')}</p>
        )}
      </div>
    </div>
  )
}
