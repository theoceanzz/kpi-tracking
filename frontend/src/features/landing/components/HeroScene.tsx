import { type CSSProperties } from 'react'
import { ChevronDown } from 'lucide-react'
import { GhostButton, PrimaryButton, Screenshot } from './primitives'
import { useTranslation } from 'react-i18next'

/** Cảnh mở màn: cực quang + lưới phối cảnh + tiêu đề trồi chữ + ảnh dashboard thật. */
export function HeroScene() {
  const { t } = useTranslation('landing')
  return (
    <section
      className="relative isolate overflow-hidden px-5 pb-16 pt-24 sm:px-8 sm:pt-28 lg:px-12 lg:pt-32"
    >
      {/* Nền: chỉ còn lớp phủ trắng mềm ở mép trên — các vệt sáng cực quang và lưới kẻ đã bỏ (Impeccable: radial-spotlight-glow, codex-grid-background). */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-white" />
      </div>

      <div className="mx-auto max-w-5xl text-center">

        {/* Khẩu hiệu thương hiệu, CỐ Ý không dịch: mọi ngôn ngữ đều hiện nguyên câu tiếng Anh;
            phần giải nghĩa theo ngôn ngữ nằm ở dòng mô tả nhỏ bên dưới.

            Từ sm trở lên: đúng HAI dòng (đen một dòng, gradient một dòng), không xuống dòng. Cỡ chữ
            tính theo bề rộng CỦA KHUNG NÀY (cqw), không theo màn hình (vw) — khung cha chỉ rộng
            max-w-5xl nên tính theo vw thì dòng gradient (~24.5em, dòng dài nhất) tràn ra và bị cắt.
            Khung tiêu đề được nới ra ngoài max-w-5xl (tối đa 1280px) để chữ không bé quá.
            Màn điện thoại quá hẹp để giữ một dòng nên cho xuống dòng tự nhiên.
            Dòng gradient dùng background-clip:text nên phải có padding dưới — không thì phần chữ
            thò xuống (g, p, y) nằm ngoài hộp và bị cắt. */}
        <div className="@container sm:relative sm:left-1/2 sm:w-[min(94vw,1280px)] sm:-translate-x-1/2">
          <h1 className="mx-auto text-[28px] font-black leading-[1.18] tracking-tight text-slate-900 text-balance sm:whitespace-nowrap sm:text-[min(3.75cqw,60px)]">
            <span className="lp-word block pb-[0.08em]" style={{ '--lp-delay': '120ms' } as CSSProperties}>
              AI-powered goals, performance,
            </span>
            <span
              className="lp-word block px-[0.05em] pb-[0.18em] -mb-[0.1em] text-[color:var(--lp-ink-accent)]"
              style={{ '--lp-delay': '300ms' } as CSSProperties}
            >
              competency mapping, recognition &amp; rewards.
            </span>
          </h1>
        </div>

        <p
          className="lp-word mx-auto mt-6 max-w-3xl text-base text-slate-600 sm:text-xl"
          style={{ '--lp-delay': '650ms' } as CSSProperties}
        >
          {t('HeroScene.assignMeasureEvaluateRewardOnOne')}
        </p>

        <div
          className="lp-word mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          style={{ '--lp-delay': '800ms' } as CSSProperties}
        >
          <PrimaryButton to="/login" size="lg" className="w-full sm:w-auto">
            {t('HeroScene.tryItFree')}
          </PrimaryButton>
          <GhostButton href="#demo" size="lg" className="w-full sm:w-auto">
            {t('HeroScene.seeKeygoInAction')}
          </GhostButton>
        </div>
      </div>

      {/* Ảnh dashboard thật — không nghiêng, không đè gì lên để giữ nét và đúng nội dung */}
      <div className="lp-frame-in relative mx-auto mt-16 max-w-[1440px] sm:mt-24">
        <Screenshot
          src="dashboard.webp"
          alt={t('HeroScene.keygosOverviewScreenUnitKpiMetrics')}
          title="app.keygo.vn/dashboard"
          priority
        />
      </div>

      <a
        href="#story"
        className="mx-auto mt-14 flex w-fit flex-col items-center gap-1 text-xs font-bold tracking-wide text-slate-600 transition-colors hover:text-slate-700"
      >
        {t('HeroScene.scrollToSeeTheStory')}
        <ChevronDown className="lp-scroll-hint h-5 w-5" />
      </a>
    </section>
  )
}
