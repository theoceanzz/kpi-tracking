import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

// `text-wrap` là shorthand, đặt lại cả `text-wrap-mode: wrap`. Khai ngoài @layer thì nó thắng
// `truncate` / `whitespace-nowrap` của Tailwind (từng làm hỏng 194 chỗ cắt chữ trên <p>, <li>, <h1–h4>).
it('text-wrap chỉ được khai trong @layer base', () => {
  const css = readFileSync('src/index.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\r/g, '')
  expect(css).toMatch(/text-wrap:/)
  expect(css.replace(/^@layer base \{[\s\S]*?^\}/gm, '')).not.toMatch(/text-wrap:/)
})
