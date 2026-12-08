// Dữ liệu danh mục cho trang quản trị.
import type { Payload } from 'payload'

import { DEFAULT_MENU, categorySlug, type MenuItem, type MenuLink } from '@/modules/appearance/menu'

export async function allCategories(payload: Payload, user: any) {
  return (
    await payload.find({
      collection: 'product-categories',
      sort: 'title',
      limit: 2000,
      depth: 0,
      select: { title: true, slug: true, visible: true },
      user,
      overrideAccess: false,
    })
  ).docs as any[]
}

export async function categoryOptions(payload: Payload, user: any) {
  const list = await allCategories(payload, user)
  const seen = new Map<string, number>()
  for (const c of list) seen.set(c.title, (seen.get(c.title) || 0) + 1)
  // Danh mục trùng tên được kèm đường dẫn để phân biệt.
  return list.map((c) => ({
    value: String(c.id),
    label: `${c.title}${seen.get(c.title)! > 1 ? ` (${c.slug})` : ''}${c.visible === false ? ' – đang ẩn' : ''}`,
  }))
}

export async function currentMenu(payload: Payload): Promise<MenuItem[]> {
  const saved = (await payload.findGlobal({ slug: 'menu', depth: 0 })) as any
  return Array.isArray(saved?.items) && saved.items.length ? saved.items : DEFAULT_MENU
}

/** Liệt kê những gì bị ảnh hưởng khi xóa hoặc ẩn một danh mục. */
export async function categoryImpact(payload: Payload, user: any, doc: { id: number; slug: string }) {
  const out: string[] = []
  const products = (await payload.count({ collection: 'products', where: { categories: { in: [doc.id] } }, user, overrideAccess: false }))
    .totalDocs
  if (products) out.push(`${products} sản phẩm đang thuộc danh mục này. Xóa danh mục KHÔNG xóa sản phẩm, chỉ gỡ sản phẩm khỏi danh mục.`)

  const hits: string[] = []
  const check = (l: MenuLink, path: string) => categorySlug(l.href) === doc.slug && hits.push(path)
  for (const item of await currentMenu(payload)) {
    check(item, item.label)
    for (const child of item.children || []) check(child, `${item.label} › ${child.label}`)
  }
  if (hits.length) out.push(`Đang nằm trên menu: ${hits.join('; ')}. Các mục menu này sẽ tự ẩn.`)

  const pages = (
    await payload.find({
      collection: 'pages',
      where: { body: { like: `/danh-muc/${doc.slug}"` } },
      limit: 20,
      depth: 0,
      select: { path: true },
      user,
      overrideAccess: false,
    })
  ).docs as any[]
  if (pages.length)
    out.push(
      `Trang có liên kết tới danh mục này: ${pages.map((p) => p.path).join(', ')}. Cần sửa hoặc bỏ liên kết, nếu không khách sẽ gặp trang lỗi.`,
    )
  return out
}
