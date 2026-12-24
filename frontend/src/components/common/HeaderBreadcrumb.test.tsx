import { afterEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { useTourStore } from '@/store/tourStore'

vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock('@/features/organization/hooks/useNavLabels', () => ({ useNavLabels: () => ({ labelOf: (i: { id: string }) => i.id }) }))

const { default: HeaderBreadcrumb } = await import('./HeaderBreadcrumb')

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined
let host: HTMLDivElement

async function render(url: string) {
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
  await act(async () => root!.render(<MemoryRouter initialEntries={[url]}><HeaderBreadcrumb /></MemoryRouter>))
}

afterEach(async () => {
  await act(async () => {
    root?.unmount()
    useTourStore.getState().setNavScope(null, null)
  })
  host.remove()
})

describe('HeaderBreadcrumb', () => {
  it('ghi tên mục mà khung trang báo đang mở', async () => {
    useTourStore.getState().setNavScope('my-space', 'my-rewards')
    await render('/me?section=my-rewards')
    expect(host.querySelector('nav')?.textContent).toContain('my-rewards')
  })

  it('không ghi gì khi URL trỏ mục bị tắt và trang đã lùi về lưới thẻ', async () => {
    useTourStore.getState().setNavScope('my-space', null)
    await render('/me?section=my-rewards')
    expect(host.textContent).toBe('')
  })
})
