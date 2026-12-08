/** Phần khung cố định của mọi trang: đầu trang (menu) và chân trang. */
import fs from 'node:fs'
import path from 'node:path'

import { desktopMenu, mobileMenu, type MenuItem } from '@/modules/appearance/menu'
import type { Theme } from '@/modules/appearance/theme'
import { esc } from '@/shared/html/escape'

const template = (name: string) => fs.readFileSync(path.join(process.cwd(), 'src/site/templates', name), 'utf8')
const HEADER = template('header.html')

export const FOOTER = template('footer.html')

export function renderHeader(pagePath: string, menu: MenuItem[], theme: Theme) {
  const topbar = [theme.topbarLeft, theme.topbarRight]
    .filter(Boolean)
    .map((t) => `<span>${esc(t)}</span>`)
    .join('<span class="topbar-sep">|</span>')
  return HEADER.replace('{{TOPBAR_TEXT}}', () => topbar)
    .replace('{{MENU_DESKTOP}}', () => desktopMenu(menu, pagePath))
    .replace('{{MENU_MOBILE}}', () => mobileMenu(menu))
}
