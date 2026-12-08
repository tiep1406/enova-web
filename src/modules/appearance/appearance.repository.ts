/** Repository của phần giao diện: thông tin chung, menu, màu sắc, bố cục trang chủ. */
import { DEFAULT_MENU, visibleMenu, type MenuItem } from '@/modules/appearance/menu'
import { DEFAULT_THEME, normalizeTheme, type Theme } from '@/modules/appearance/theme'
import type { SiteSettings } from '@/modules/appearance/contact-defaults'
import { listCategories } from '@/modules/catalog/catalog.repository'
import type { HomeBlock } from '@/modules/page-builder/blocks/model'
import { cached } from '@/shared/cache'
import { getClient } from '@/shared/payload/client'

const readGlobal = async (slug: 'settings' | 'menu' | 'theme' | 'home') =>
  (await getClient()).findGlobal({ slug, depth: 0 }) as Promise<any>

export const getSettings = () => cached('settings', () => readGlobal('settings') as Promise<SiteSettings>)

/** Menu đang hiển thị: đã bỏ mục ẩn và mục trỏ tới danh mục không còn tồn tại. */
export const getMenu = () =>
  cached('menu', async () => {
    const saved = await readGlobal('menu')
    const items: MenuItem[] = Array.isArray(saved?.items) && saved.items.length ? saved.items : DEFAULT_MENU
    return visibleMenu(items, new Set((await listCategories()).map((c) => c.slug)))
  })

export const getTheme = () =>
  cached('theme', async (): Promise<Theme> => {
    const saved = await readGlobal('theme')
    return saved?.value ? normalizeTheme(saved.value) : DEFAULT_THEME
  })

export const getHomeLayout = () =>
  cached('home', async () => {
    const saved = await readGlobal('home')
    return Array.isArray(saved?.blocks) ? (saved.blocks as HomeBlock[]) : null
  })
