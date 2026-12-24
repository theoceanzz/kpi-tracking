import { Outlet, useLocation, Navigate, Link } from 'react-router-dom'
import Sidebar from './Sidebar'
import { useAuth } from '@/hooks/useAuth'
import { LogOut, Menu } from 'lucide-react'
import NotificationBell from '@/features/notifications/components/NotificationBell'
import ThemeCustomizer from './components/ThemeCustomizer'
import LanguageSwitcher from '@/components/common/LanguageSwitcher'
import OnboardingTour from '@/components/common/OnboardingTour'
import TourHost from '@/components/common/TourHost'
import TourHelpButton from '@/components/common/TourHelpButton'
import AiAssistantWidget from '@/features/ai/chat/components/AiAssistantWidget'
import HeaderBreadcrumb from '@/components/common/HeaderBreadcrumb'
import CheckinReminderBanner from '@/features/rewards/components/CheckinReminderBanner'
import RewardActivityTicker from '@/features/rewards/components/RewardActivityTicker'
import CelebrationHost from '@/features/rewards/celebration/CelebrationHost'
import { DashboardToolbarSlot } from '@/components/common/dashboard/DashboardToolbarSlot'
import { useState, useEffect } from 'react'
import WorkflowHandoffBar from '@/features/kpi/workflow/components/WorkflowHandoffBar'
import { Button } from '@/components/ui/button'
import { BrandLogo } from '@/components/common/BrandLogo'
import { useTranslation } from 'react-i18next'

export default function AppLayout() {
  const { t } = useTranslation('layout')
  const { user, logout, refreshUser } = useAuth()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const location = useLocation()

  // Refresh user info on mount to ensure roles/names are up to date
  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [location.pathname])

  if (user?.requirePasswordChange) {
    return <Navigate to="/force-password-change" replace />
  }

  return (
    // `fixed inset-0` chứ không phải `h-screen`: khung app phải đúng bằng khung nhìn VÀ
    // không đóng góp chiều cao nào cho tài liệu. `h-screen` là 100vh — trị số bỏ qua
    // thanh cuộn ngang, nên chỉ cần một thứ bên trong làm tràn ngang là tài liệu cao hơn
    // phần nhìn thấy được và trình duyệt vẽ THÊM một thanh cuộn nữa ở mép phải, chồng lên
    // thanh cuộn thật của <main>. Ra khỏi luồng thì body không còn gì để cuộn, chỉ <main>
    // cuộn — đúng một thanh.
    // Không khoá `overflow` trên body để chữa: trang giới thiệu ở `/` nằm ngoài layout này
    // và vẫn cần cuộn tài liệu bình thường.
    <div className="fixed inset-0 flex overflow-hidden bg-[var(--color-background)]">
      <OnboardingTour />
      {/* Một chỗ duy nhất chạy hướng dẫn cho mọi màn hình — xem TourHost. */}
      <TourHost />
      {/* Hiệu ứng ăn mừng (điểm danh, đổi quà, được thưởng) — một bộ chạy cho mọi trang, gọi qua celebrate(). */}
      <CelebrationHost />
      {/* Chatbot nổi ở mọi trang. Ẩn trên /ai-assistant vì trang đó đã là trợ lý toàn màn hình.
          Đặt trong AppLayout nên không bị unmount khi đổi route -> hội thoại giữ nguyên. */}
      {location.pathname !== '/ai-assistant' && <AiAssistantWidget />}
      <Sidebar isMobileOpen={isMobileMenuOpen} onCloseMobile={() => setIsMobileMenuOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden md:pl-0">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-card)] px-4 md:px-6">
          <div className="flex items-center gap-3 lg:hidden">
            {/* `ml-[9px]`: biểu tượng thẳng cột với chữ trong thẻ (viền 1px + p-5) bên dưới. */}
            <Button variant="ghost" size="icon" className="ml-[9px]" onClick={() => setIsMobileMenuOpen(true)} aria-label={t('AppLayout.openMenu')}>
              <Menu aria-hidden="true" />
            </Button>
            {/* Màn hẹp bỏ logo (đã có nút menu) để chừa chỗ cho nút hướng dẫn. */}
            <Link to="/" className="hidden sm:flex items-center" aria-label="KeyGo">
              <BrandLogo className="hidden h-7 sm:block dark:sm:hidden" />
              <BrandLogo variant="white" className="hidden h-7 dark:sm:block" />
            </Link>
          </div>

          {/* Nút đóng/mở thanh bên đã chuyển vào chính thanh bên — nó điều khiển thanh
              bên nên phải nằm ở đó, và khi thu gọn thì vẫn với tới được ngay trên rãnh.
              Chỗ này giờ dành cho đường dẫn phân cấp: nó cho biết đang ở đâu và có nút
              quay ra, hữu ích hơn hẳn lời chào lặp lại ở mọi trang. */}
          {/* `lg:pl-2`: mũi tên quay lại thẳng cột với chữ trong thẻ (thẻ viền 1px + p-5) ngay bên dưới. */}
          <div className="flex-1 min-w-0 lg:pl-2">
            <HeaderBreadcrumb />
          </div>

          <div className="ml-auto flex items-center gap-1">
            {/* Cụm tuỳ chỉnh widget của trang chủ bắn vào đây — xem DashboardToolbarSlot. */}
            <DashboardToolbarSlot />
            {/* Màn hẹp (< sm) không đủ chỗ cho cả cụm: bỏ nút đăng xuất (vẫn còn trong menu người dùng ở
                thanh bên) và logo bên trái, nếu không chúng đè lên nút Quay lại của đường dẫn phân cấp. Nút
                hướng dẫn thì giữ — đó là đường duy nhất để mở lại bài hướng dẫn. */}
            <TourHelpButton />
            <NotificationBell />
            <LanguageSwitcher />
            <ThemeCustomizer />

            <Button variant="ghost" size="icon" className="hidden sm:inline-flex text-[var(--color-error)] hover:bg-[var(--color-error-bg)] hover:text-[var(--color-error)]" onClick={logout} aria-label={t('AppLayout.signOut')} title={t('AppLayout.signOut')}>
              <LogOut aria-hidden="true" />
            </Button>
          </div>
        </header>

        {/* Nhắc điểm danh: ngoài <main> nên không cuộn mất theo nội dung, và ngay dưới
            header ở mọi trang. Tự ẩn hoàn toàn khi không có gì để nhắc. */}
        <CheckinReminderBanner />

        {/* Bảng tin điểm thưởng: cũng ngoài <main> nên không cuộn mất theo nội dung, và
            chạy ở mọi trang chứ không nằm trong tab thưởng — cả công ty thấy ai vừa được
            thưởng mà không phải mở tab nào. Nằm DƯỚI banner điểm danh: kia là việc cần
            người dùng bấm, đây chỉ là tin để liếc qua. Tự ẩn khi chưa có tin, và ẩn hẳn
            khi người dùng bấm x cho tới lúc có tin mới hơn. */}
        <RewardActivityTicker />

        {/* Main content — full-page routes opt out of padding */}
        {/* `max-w-full` chứ không phải `max-w-[100vw]`: 100vw tính cả bề rộng thanh cuộn
            dọc, nên trần đó luôn rộng hơn chỗ thật sự có — đúng cái sinh ra tràn ngang mà
            `overflow-x:clip` bên cạnh đang phải chặn. Trần theo phần tử cha thì khít. */}
        <main className={
          location.pathname === '/ai-assistant'
            ? 'flex-1 overflow-hidden w-full max-w-full [overflow-x:clip]'
            : 'flex-1 overflow-y-auto p-4 md:p-6 w-full max-w-full [overflow-x:clip]'
        }>
          {/* Không còn thanh tiến trình ở đây. Nó lặp lại đúng những mục vốn đã nằm trên sidebar,
              nên chỉ thêm một hàng nhiễu ở đầu mọi trang KPI. Dải dưới đây chỉ hiện ngay sau một
              lần nhảy bước tự động (`?from=`), để người dùng có đường quay lại chỗ vừa rời. */}
          <WorkflowHandoffBar className="mb-5" />
          <Outlet />
        </main>
      </div>
    </div>
  )
}
