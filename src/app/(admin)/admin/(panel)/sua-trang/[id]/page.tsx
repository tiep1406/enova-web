import { notFound, redirect } from 'next/navigation'
import { requireUser } from '@/modules/auth/session'
import { allCategories, categoryOptions } from '@/modules/catalog/category-admin'
import { VisualEditor } from '@/modules/page-builder/components/VisualEditor'
import { openEditorAction } from '@/modules/page-builder/actions'
import { BLOCK_TAG, blockAttr, decodeBlock } from '@/modules/page-builder/blocks/codec'

export const metadata = { title: 'Sửa trang' }

export default async function VisualEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { payload, user } = await requireUser()
  if (user.role !== 'admin') redirect('/admin')
  const { id } = await params
  if (!/^\d+$/.test(id)) notFound()
  const exists = await payload.findByID({ collection: 'pages', id: Number(id), depth: 0, user, overrideAccess: false, disableErrors: true })
  if (!exists) notFound()

  const opened = await openEditorAction(Number(id))
  if (!opened.ok) throw new Error(opened.error)

  const [options, categories, pages] = await Promise.all([
    categoryOptions(payload, user),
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
  // Tên các sản phẩm đã được chọn tay trong khối sản phẩm của trang.
  const ids = [...opened.data.body.matchAll(BLOCK_TAG)].flatMap((m) => {
    const data = blockAttr(m[1])
    const block = data ? decodeBlock(data) : null
    return block?.type === 'products' ? block.productIds : []
  })
  const picked = ids.length
    ? (
        await payload.find({
          collection: 'products',
          where: { id: { in: ids } },
          limit: ids.length,
          depth: 0,
          select: { name: true },
          user,
          overrideAccess: false,
        })
      ).docs.map((p: any) => ({ id: p.id, name: p.name }))
    : []
  const links = [
    { href: '/san-pham', label: 'Tất cả sản phẩm' },
    { href: '/khuyen-mai', label: 'Khuyến mãi' },
    ...categories.filter((c) => c.visible !== false).map((c) => ({ href: `/danh-muc/${c.slug}`, label: `Danh mục: ${c.title}` })),
    ...(pages.docs as any[]).map((p) => ({ href: p.path as string, label: p.title as string })),
  ]
  return (
    <VisualEditor
      key={id}
      initial={opened.data}
      categories={options}
      picked={picked}
      links={[...new Map(links.map((l) => [l.href, l])).values()]}
    />
  )
}
