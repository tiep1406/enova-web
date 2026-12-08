import { redirect } from 'next/navigation'
import { requireUser } from '@/modules/auth/session'
import { allCategories, currentMenu } from '@/modules/catalog/category-admin'
import { MenuEditor } from '@/modules/appearance/components/MenuEditor'
import { PageHeader } from '@/admin/components/ui'
import { AI_PAGE, SHOW_AI_ASSISTANT } from '@/shared/features'

export const metadata = { title: 'Menu website' }

export default async function MenuPage() {
  const { payload, user } = await requireUser()
  if (user.role === 'sales') redirect('/admin')
  const [items, categories, pages] = await Promise.all([
    currentMenu(payload),
    allCategories(payload, user),
    payload.find({
      collection: 'pages',
      limit: 500,
      sort: 'path',
      depth: 0,
      select: { path: true, title: true },
      user,
      overrideAccess: false,
    }),
  ])
  const visible = categories.filter((c) => c.visible !== false)
  const links = [
    { href: '/san-pham', label: 'Tất cả sản phẩm' },
    { href: '/khuyen-mai', label: 'Khuyến mãi' },
    { href: '/kien-thuc', label: 'Tin tức' },
    ...visible.map((c) => ({ href: `/danh-muc/${c.slug}`, label: `Danh mục: ${c.title}` })),
    ...(pages.docs as any[])
      .filter((p) => SHOW_AI_ASSISTANT || p.path !== AI_PAGE)
      .map((p) => ({ href: p.path as string, label: p.title as string })),
  ]
  return (
    <>
      <PageHeader title="Menu website" description="Menu đầu trang trên máy tính và menu trên điện thoại. Sửa xong bấm “Lưu menu”." />
      <MenuEditor initial={items} links={[...new Map(links.map((l) => [l.href, l])).values()]} categories={visible.map((c) => c.slug)} />
    </>
  )
}
