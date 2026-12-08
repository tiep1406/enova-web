'use server'

import { requireUser } from '@/modules/auth/session'

export type ProductPick = { id: number; name: string }

/** Tìm sản phẩm đang hiển thị theo tên hoặc hãng, cho ô chọn sản phẩm trong trình sửa khối. */
export async function searchProductsAction(query: string): Promise<ProductPick[]> {
  const { payload, user } = await requireUser()
  const q = String(query || '')
    .trim()
    .slice(0, 80)
  if (q.length < 2) return []
  const result = await payload.find({
    collection: 'products',
    where: { and: [{ visible: { equals: true } }, { or: [{ name: { like: q } }, { brand: { like: q } }] }] },
    limit: 12,
    depth: 0,
    select: { name: true },
    user,
    overrideAccess: false,
  })
  return (result.docs as any[]).map((p) => ({ id: p.id, name: p.name }))
}
