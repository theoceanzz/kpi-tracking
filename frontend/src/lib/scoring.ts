import { OrganizationResponse } from '@/features/orgunits/api/organizationApi'
import type { PerspectiveScoreResponse } from '@/features/bsc/types'
import i18n from 'i18next'

/**
 * Pool điểm khi CHẤM: trọng số chính là điểm — KPI 25% đạt đủ ⇒ 25đ, đủ 100% ⇒ 100đ.
 * Khớp EvaluationService.SCORING_POOL ở backend.
 *
 * `maxScore` của tổ chức KHÔNG phải thang chấm mà là MẪU SỐ xếp loại (thang 150 ⇒ người
 * đạt đủ KPI được 100/150), đồng thời là trần cho KPI thưởng + phần chỉnh tay.
 */
export const SCORING_POOL = 100

export function getScoringFunctions(org?: OrganizationResponse | null) {
  const maxScore = org?.evaluationMaxScore ?? 100
  
  // Sort levels by threshold descending to check from highest to lowest
  const defaultLevels = [
    { name: i18n.t('common:scoring.excellent'), threshold: 90, color: '#10b981' },
    { name: i18n.t('common:scoring.good'), threshold: 80, color: '#3b82f6' },
    { name: i18n.t('common:scoring.fair'), threshold: 70, color: '#f59e0b' },
    { name: i18n.t('common:scoring.average'), threshold: 50, color: '#6366f1' },
    { name: i18n.t('common:scoring.weak'), threshold: 0, color: '#ef4444' },
  ]
  const levels = org?.evaluationLevels?.length 
    ? [...org.evaluationLevels].sort((a, b) => b.threshold - a.threshold)
    : defaultLevels

  const getScoreLevel = (score: number | null) => {
    if (score == null) return null
    return levels.find(l => score >= l.threshold)
  }

  const getScoreColor = (score: number | null) => {
    if (score == null) return 'text-slate-400'
    const level = getScoreLevel(score)
    if (!level) return 'text-rose-700 dark:text-rose-400'
    
    // If color is a hex, we might need inline style, but for now map common ones or use default
    if (level.color?.startsWith('#')) {
       // Return a dummy class or we handle it in components. 
       // For simplicity, let's stick to a set of predefined colors if hex matches
       const hex = level.color.toLowerCase()
       // Bậc 700 ở bản sáng: bậc 600 trên nền trắng/nền nhạt chỉ 3.1–4.1:1, dưới WCAG AA.
       if (hex === '#10b981') return 'text-emerald-700 dark:text-emerald-400'
       if (hex === '#3b82f6') return 'text-blue-700 dark:text-blue-400'
       if (hex === '#f59e0b') return 'text-amber-700 dark:text-amber-400'
       if (hex === '#6366f1') return 'text-indigo-700 dark:text-indigo-400'
       if (hex === '#ef4444') return 'text-rose-700 dark:text-rose-400'
    }
    
    return 'text-[var(--color-primary)]'
  }

  const getScoreBg = (score: number | null) => {
    if (score == null) return 'bg-slate-50 border-slate-200 dark:bg-slate-800/50 dark:border-slate-700'
    const level = getScoreLevel(score)
    if (!level) return 'bg-rose-50 border-rose-100 dark:bg-rose-900/20 dark:border-rose-900/40'
    
    if (level.color?.startsWith('#')) {
       const hex = level.color.toLowerCase()
       if (hex === '#10b981') return 'bg-emerald-50 border-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-900/40'
       if (hex === '#3b82f6') return 'bg-blue-50 border-blue-100 dark:bg-blue-900/20 dark:border-blue-900/40'
       if (hex === '#f59e0b') return 'bg-amber-50 border-amber-100 dark:bg-amber-900/20 dark:border-amber-900/40'
       if (hex === '#6366f1') return 'bg-indigo-50 border-indigo-100 dark:bg-indigo-900/20 dark:border-indigo-900/40'
       if (hex === '#ef4444') return 'bg-rose-50 border-rose-100 dark:bg-rose-900/20 dark:border-rose-900/40'
    }

    return 'bg-[var(--color-primary)]/10 border-[var(--color-primary)]/20'
  }

  const getScoreLabel = (score: number | null) => {
    if (score == null) return i18n.t('common:scoring.notScored')
    const level = getScoreLevel(score)
    return level ? level.name : i18n.t('common:scoring.notMet')
  }

  return { getScoreColor, getScoreBg, getScoreLabel, maxScore, levels }
}

/**
 * Tổ chức có dùng MA TRẬN xếp loại hay không.
 *
 * Ma trận cần ĐỦ HAI TRỤC — điểm hành vi (hàng) và % hoàn thành KPI (cột) — mà một loại
 * KPI chỉ cấp được MỘT trục. Tổ chức đủ hai trục khi:
 * 1. bật KPI định tính ⇒ có cả hai loại KPI (định lượng ở cột, định tính ở hàng); hoặc
 * 2. bật chấm hạnh kiểm ⇒ điểm hạnh kiểm bù đúng trục còn trống.
 *
 * Đây là cờ cấp TỔ CHỨC để mở/ẩn màn hình. Từng người trong từng đợt vẫn có thể thiếu
 * trục (vd chỉ có KPI định tính mà tổ chức không chấm hạnh kiểm) — khi đó người đó không
 * có xếp loại, chứ hệ thống không bịa trục để ép ra hạng.
 */
export function usesPerformanceMatrix(
  org?: { enableQualitative?: boolean; enableConduct?: boolean } | null
): boolean {
  return !!(org?.enableQualitative || org?.enableConduct)
}

/**
 * Tooltip giải thích điểm một hạng mục BSC.
 * Hạng mục đặt "mục tiêu mong muốn" tự chấm theo mục tiêu của chính nó (kiểu OKR) nên cần nói rõ
 * con số thực đạt/mục tiêu; hạng mục còn lại vẫn là trung bình có trọng số các KPI con.
 */
/**
 * Điểm BSC đang phủ bao nhiêu trọng số của thẻ.
 *
 * Thẻ để "Bỏ qua hạng mục rỗng" (RENORMALIZE, mặc định) thì điểm = Σ(% đạt × trọng số) / Σ trọng số
 * của các hạng mục ĐÃ CÓ số — một hạng mục 20% có số thì điểm BSC bằng đúng % đạt của nó, trông như
 * điểm cả thẻ. `renormalized` cho biết đang ở trường hợp đó để giao diện ghi rõ "tính trên X%".
 * Suy từ chính breakdown (Σ đóng góp ≠ điểm) nên dùng được cả cho phiếu đã lưu, không cần biết
 * chính sách của thẻ; thẻ "Tính 0" hoặc đã đủ số thì Σ đóng góp = điểm.
 */
export function bscCoverage(perspectives: PerspectiveScoreResponse[], bscScore: number | null | undefined) {
  let totalWeight = 0, presentWeight = 0, contribution = 0, present = 0
  for (const p of perspectives) {
    const w = p.weightPercentage ?? 0
    totalWeight += w
    if (p.achievementPercent == null) continue
    present++
    presentWeight += w
    contribution += p.weightedScore ?? (w * p.achievementPercent) / 100
  }
  const round1 = (n: number) => Math.round(n * 10) / 10
  const renormalized = bscScore != null && presentWeight > 0 && presentWeight < totalWeight - 0.01
    && Math.abs(bscScore - contribution) > 0.05
  return {
    totalWeight: round1(totalWeight),
    presentWeight: round1(presentWeight),
    /** Σ(% đạt × trọng số) — điểm nếu hạng mục chưa có số tính 0. */
    contribution: round1(contribution),
    present,
    count: perspectives.length,
    renormalized,
  }
}

export function describePerspectiveScore(p: PerspectiveScoreResponse): string {
  const unit = p.unit ? ` ${p.unit}` : ''
  const achieved = p.achievementPercent != null ? `${p.achievementPercent.toFixed(1)}%` : null
  if (p.scoredByTarget) {
    const progress = p.actualValue != null && p.targetValue != null
      ? `${p.actualValue}${unit} / ${p.targetValue}${unit}`
      : i18n.t('common:scoring.noQuantitativeKpis')
    const floor = p.minimumValue != null ? i18n.t('common:scoring.minimum', { minimumValue: p.minimumValue, unit }) : ''
    return i18n.t('common:scoring.selfScoredAgainstTheItemTarget', { name: p.name, progress, floor })
      + i18n.t('common:scoring.achievedWeight', { value: achieved ?? '—', weightPercentage: p.weightPercentage })
  }
  return i18n.t('common:scoring.weightedAverageOfChildKpisAchieved', { name: p.name, value: achieved ?? i18n.t('common:scoring.noKpis') })
    + i18n.t('common:scoring.weight', { weightPercentage: p.weightPercentage })
}
