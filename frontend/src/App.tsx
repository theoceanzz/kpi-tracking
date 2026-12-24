import { RouterProvider } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { queryClient } from '@/lib/queryClient'
import { router } from '@/router'
import { useEffect } from 'react'
import GlobalUploadProgress from '@/components/common/GlobalUploadProgress'
import { useThemeStore, applyTheme } from '@/store/themeStore'
import { useClearNumberInputOnFocus } from '@/hooks/useClearNumberInputOnFocus'

/**
 * Màu toast theo token của hệ thống. Bộ màu sẵn của Sonner trượt AA (chữ thành công #008a2e trên
 * #ecfdf3 chỉ 4.3:1) và không đổi theo bản tối.
 */
const TOAST_COLORS = Object.fromEntries(
  (['success', 'warning', 'error', 'info'] as const).flatMap(tone => [
    [`--${tone}-bg`, `var(--color-${tone}-bg)`],
    [`--${tone}-border`, `var(--color-${tone}-border)`],
    [`--${tone}-text`, `var(--color-${tone})`],
  ]),
) as React.CSSProperties

export default function App() {
  const { isDark, primaryColor } = useThemeStore()

  useClearNumberInputOnFocus()

  // Giá trị persist chỉ nằm trong localStorage; phải ghi lên <html> một lần khi khởi động.
  useEffect(() => {
    applyTheme(primaryColor, isDark)
  }, [isDark, primaryColor])

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <GlobalUploadProgress />
      <Toaster
        position="top-center"
        richColors
        closeButton
        duration={4000}
        style={TOAST_COLORS}
        toastOptions={{
          // Theo phông của body thay vì ghim cứng một tên phông.
          style: { fontFamily: 'inherit' },
        }}
      />
    </QueryClientProvider>
  )
}
