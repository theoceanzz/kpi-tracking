import { useCountUp } from '../hooks/useCountUp'
import { useInView } from '../hooks/useInView'
import { Reveal } from './primitives'
import i18n from 'i18next'
import { perLanguage } from '@/i18n/perLanguage'

const TAGS = perLanguage(() => (['OKR', 'KPI', 'BSC', i18n.t('landing:StatsBand.conduct'), i18n.t('landing:StatsBand.kpiWaterfall'), i18n.t('landing:StatsBand.periodEvaluations'), i18n.t('landing:StatsBand.rewardsGifts'), i18n.t('landing:StatsBand.wallet'), 'K.AI', i18n.t('landing:StatsBand.customizableDashboard'), i18n.t('landing:StatsBand.excelImport'), i18n.t('landing:StatsBand.larkSignIn'), 'White label']))

/** Dải liệt kê module. Trước đây chạy ngang vô hạn (marquee) — đã bỏ theo Impeccable: chữ trôi
 *  thì không đọc kịp, không dừng được bằng bàn phím. Giờ là danh sách tĩnh tự xuống dòng. */
export function Marquee() {
  return (
    <div className="border-y border-slate-200 bg-slate-50 px-5 py-5 sm:px-8 lg:px-12">
      <ul className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-2">
        {TAGS().map((t) => (
          <li
            key={t}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-semibold text-slate-600"
          >
            {t}
          </li>
        ))}
      </ul>
    </div>
  )
}

const STATS = perLanguage(() => ([
  { to: 40, suffix: '%', label: i18n.t('landing:StatsBand.higherTeamProductivity') },
  { to: 2, suffix: 'x', label: i18n.t('landing:StatsBand.goalCompletionSpeed') },
  { to: 95, suffix: '%', label: i18n.t('landing:StatsBand.userSatisfactionRate') },
  { to: 100, suffix: '%', label: i18n.t('landing:StatsBand.transparentEvaluationData') },
]))

/** Bốn con số đếm lên khi cuộn tới. */
export function StatsBand() {
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.4 })
  return (
    <section ref={ref} className="lp-section-alt px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-6 lg:grid-cols-4">
        {STATS().map((s, i) => (
          <Reveal key={s.label} delay={i * 100}>
            <Stat {...s} active={inView} />
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function Stat({ to, suffix, label, active }: { to: number; suffix: string; label: string; active: boolean }) {
  const v = useCountUp(to, active, 1800)
  return (
    <div className="relative rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
      <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/60 to-transparent" />
      <div className="text-4xl font-black tabular-nums text-slate-900 sm:text-5xl lg:text-6xl">
        {Math.round(v)}
        {suffix}
      </div>
      <div className="mt-2 text-xs font-semibold tracking-wide text-slate-600 sm:text-sm">{label}</div>
    </div>
  )
}
