/** Repository của danh mục hàng hóa: mọi truy vấn sản phẩm cho website đi qua đây. */
import type { Where } from 'payload'

import type { ProductsBlock } from '@/modules/page-builder/blocks/model'
import { cached } from '@/shared/cache'
import { getClient } from '@/shared/payload/client'

/** Các trường đủ để vẽ một thẻ sản phẩm. */
export const CARD_FIELDS = {
  name: true,
  slug: true,
  brand: true,
  productType: true,
  price: true,
  priceUnit: true,
  priceValue: true,
  comparePrice: true,
  image: true,
  link: true,
  stockLabel: true,
  specs: true,
} as const

const visible: Where = { visible: { equals: true } }

/** Sản phẩm đang giảm giá: giá gốc lớn hơn giá bán. */
export const isOnSale = (p: any) => p.comparePrice > p.priceValue && p.priceValue > 0

export const listCategories = () =>
  cached(
    'categories',
    async () =>
      (await (await getClient()).find({ collection: 'product-categories', where: visible, sort: 'title', limit: 500, depth: 0 }))
        .docs as any[],
  )

export const listProductPaths = async () =>
  (
    await (
      await getClient()
    ).find({ collection: 'products', where: visible, limit: 5000, depth: 0, select: { slug: true, updatedAt: true } })
  ).docs as any[]

/** Nhóm sản phẩm đầu danh sách, dùng cho các mã {{PRODUCTS:...}} đặt trong trang. */
export const listShowcaseProducts = () =>
  cached(
    'products',
    async () =>
      (
        await (
          await getClient()
        ).find({
          collection: 'products',
          where: visible,
          sort: ['order', 'createdAt'],
          limit: 48,
          depth: 1,
          select: { ...CARD_FIELDS, categories: true },
        })
      ).docs as any[],
  )

export async function paginateProducts(conditions: Where[], sort: string, page: number, perPage: number) {
  return (await getClient()).find({
    collection: 'products',
    where: { and: [visible, ...conditions] },
    sort: [sort, 'id'],
    limit: perPage,
    page,
    depth: 1,
    select: CARD_FIELDS,
  })
}

export async function findProductBySlug(slug: string) {
  return (
    await (await getClient()).find({ collection: 'products', where: { and: [{ slug: { equals: slug } }, visible] }, limit: 1, depth: 1 })
  ).docs[0] as any
}

export async function findRelatedProducts(productId: number, categoryIds: number[]) {
  const result = await (
    await getClient()
  ).find({
    collection: 'products',
    where: { and: [visible, { id: { not_equals: productId } }, ...(categoryIds.length ? [{ categories: { in: categoryIds } }] : [])] },
    sort: ['order'],
    limit: 4,
    depth: 1,
    select: CARD_FIELDS,
  })
  return result.docs
}

/** Sản phẩm của một khối "Nhóm sản phẩm" và đường dẫn "Xem tất cả" tương ứng. */
export const findBlockProducts = (block: ProductsBlock) =>
  cached(`home-products:${JSON.stringify(block)}`, async () => {
    const conditions: Where[] = [visible]
    let link = '/san-pham'
    if (block.source === 'category') {
      const category = (await listCategories()).find((c) => c.id === block.categoryId)
      // Danh mục đã xóa hoặc đang ẩn thì khối tự ẩn.
      if (!category) return { docs: [] as any[], link }
      conditions.push({ categories: { in: [category.id] } })
      link = `/danh-muc/${category.slug}`
    }
    if (block.source === 'sale') {
      conditions.push({ comparePrice: { greater_than: 0 } })
      link = '/khuyen-mai'
    }
    if (block.source === 'manual') conditions.push({ id: { in: block.productIds } })
    const result = await (
      await getClient()
    ).find({
      collection: 'products',
      where: { and: conditions },
      sort: block.source === 'newest' ? ['-createdAt', 'order'] : ['order', 'id'],
      // Giá khuyến mãi phải lớn hơn giá bán nên lấy dư rồi lọc.
      limit: block.source === 'sale' ? 200 : block.source === 'manual' ? block.productIds.length : block.limit,
      depth: 1,
      select: CARD_FIELDS,
    })
    let docs = result.docs as any[]
    if (block.source === 'sale') docs = docs.filter(isOnSale).slice(0, block.limit)
    if (block.source === 'manual') docs = block.productIds.map((id) => docs.find((p) => p.id === id)).filter(Boolean)
    return { docs, link }
  })
