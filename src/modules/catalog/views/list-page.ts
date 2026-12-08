/** Trang danh sách sản phẩm: tất cả, theo danh mục, tìm kiếm và khuyến mãi. */
import type { Where } from 'payload'

import { esc } from '@/shared/html/escape'
import { cleanDescription } from '@/shared/html/sanitize'
import { isOnSale, listCategories, paginateProducts } from '@/modules/catalog/catalog.repository'
import { breadcrumbs } from './breadcrumbs'
import { productGrid } from './product-card'

const PER_PAGE = 24

export type Query = Record<string, string>
export type ListKind = 'all' | 'category' | 'sale'
export type CatalogView = { title: string; description: string; body: string; noindex?: boolean }

const SORTS = [
  ['', 'Mới nhất'],
  ['gia-tang', 'Giá thấp → cao'],
  ['gia-giam', 'Giá cao → thấp'],
]
const current = (active: boolean, value = 'true') => (active ? ` aria-current="${value}"` : '')

const searchForm = (q: string) =>
  `<form class="ct-search" action="/san-pham" method="get" role="search"><label class="sr-only" for="ct-q">Tìm sản phẩm</label><input id="ct-q" type="search" name="q" value="${esc(q)}" placeholder="Tìm theo tên hoặc hãng: Deye, Makita, đèn đường..." maxlength="80"><button type="submit" class="btn btn-gold">Tìm</button></form>`

/** Nút lọc nhanh: các danh mục được đánh dấu "Hiện ở hàng nút lọc". */
const filterChips = (filters: any[], active: string) =>
  `<div class="ct-chips" aria-label="Nhóm sản phẩm"><a href="/san-pham"${current(!active)}>Tất cả</a>${filters
    .map((c) => `<a href="/san-pham?nhom=${encodeURIComponent(c.slug)}"${current(c.slug === active)}>${esc(c.title)}</a>`)
    .join('')}</div>`

const allCategories = (categories: any[], activeId?: number) =>
  `<details class="ct-allcats"><summary>Tất cả danh mục (${categories.length})</summary><div>${categories.map((c) => `<a href="/danh-muc/${esc(c.slug)}"${current(c.id === activeId)}>${esc(c.title)}</a>`).join('')}</div></details>`

function pager(page: number, total: number, href: (page: number) => string) {
  if (total <= 1) return ''
  const pages = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, total])]
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b)
  const links = pages.map(
    (n, i) => `${i && n - pages[i - 1] > 1 ? '<span>…</span>' : ''}<a href="${esc(href(n))}"${current(n === page, 'page')}>${n}</a>`,
  )
  return `<nav class="ct-pager" aria-label="Phân trang">${links.join('')}</nav>`
}

export async function renderListPage(kind: ListKind, slug: string, query: Query): Promise<CatalogView | null> {
  const categories = await listCategories()
  const category = kind === 'category' ? categories.find((c) => c.slug === slug) : null
  if (kind === 'category' && !category) return null

  const q =
    kind === 'all'
      ? String(query.q || '')
          .trim()
          .slice(0, 80)
      : ''
  const filters = categories.filter((c) => c.inFilter).sort((a, b) => (a.filterOrder ?? 100) - (b.filterOrder ?? 100) || a.id - b.id)
  // Vẫn nhận link cũ dùng tên nhóm thay cho slug.
  const chip = kind === 'all' && query.nhom ? filters.find((c) => c.slug === query.nhom || c.title === query.nhom) : undefined
  const group = chip?.slug || ''
  const sort = query.sap === 'gia-tang' ? 'priceValue' : query.sap === 'gia-giam' ? '-priceValue' : 'order'
  const page = Math.min(Math.max(parseInt(query.trang || '1', 10) || 1, 1), 500)

  const conditions: Where[] = []
  if (category) conditions.push({ categories: { in: [category.id] } })
  if (chip) conditions.push({ categories: { in: [chip.id] } })
  if (q) conditions.push({ or: [{ name: { like: q } }, { brand: { like: q } }] })
  // Sắp theo giá thì bỏ sản phẩm chưa có giá.
  if (sort !== 'order') conditions.push({ priceValue: { greater_than: 0 } })
  if (kind === 'sale') conditions.push({ comparePrice: { greater_than: 0 } })
  const result = await paginateProducts(conditions, sort, page, PER_PAGE)

  const title = category ? category.title : kind === 'sale' ? 'Khuyến mãi' : q ? `Kết quả tìm “${q}”` : chip?.title || 'Sản phẩm'
  const base = category ? `/danh-muc/${category.slug}` : kind === 'sale' ? '/khuyen-mai' : '/san-pham'
  const withParams = (extra: Query) => {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries({ q, nhom: group, sap: query.sap || '', ...extra })) if (v) params.set(k, v)
    const s = params.toString()
    return base + (s ? '?' + s : '')
  }

  const sorter =
    kind === 'sale'
      ? ''
      : `<div class="ct-sort"><span>Sắp xếp:</span>${SORTS.map(([v, label]) => `<a href="${esc(withParams({ sap: v }))}"${current((query.sap || '') === v)}>${label}</a>`).join('')}</div>`
  const items = kind === 'sale' ? result.docs.filter(isOnSale) : result.docs
  const grid = items.length
    ? productGrid(items)
    : '<p class="ct-empty">Không có sản phẩm phù hợp. Hãy thử từ khóa khác hoặc liên hệ ENOVA để được hỗ trợ.</p>'
  const count = result.totalDocs
  const trail: [string, string?][] = category || kind === 'sale' ? [['Sản phẩm', '/san-pham'], [title]] : [['Sản phẩm']]
  const parts = [
    breadcrumbs(trail),
    `<h1>${esc(title)}</h1><p class="ct-count">${count} sản phẩm</p>`,
    searchForm(q),
    kind === 'all' && filters.length ? filterChips(filters, group) : '',
    allCategories(categories, category?.id),
    sorter,
    grid,
    pager(page, result.totalPages, (n) => withParams({ trang: n > 1 ? String(n) : '' })),
    category?.description ? `<div class="ct-desc ct-prose">${cleanDescription(category.description)}</div>` : '',
  ]

  return {
    title: `${title}${page > 1 ? ` – trang ${page}` : ''} | ENOVA`,
    description: `${title} tại ENOVA: ${count} sản phẩm.`,
    noindex: Boolean(q),
    body: `<main id="main"><section class="container ct-page">${parts.join('')}</section></main>`,
  }
}
