/**
 * Đếm nơi đang dùng một ảnh, để không cho xóa ảnh còn được tham chiếu. Ảnh có thể được liên kết
 * bằng quan hệ trong cơ sở dữ liệu, hoặc chèn thẳng đường dẫn vào nội dung HTML và cấu hình.
 */
import type { Payload } from 'payload'

/**
 * Mọi cách viết đường dẫn của ảnh trong nội dung: tên file nguyên dạng hoặc đã mã hóa (ví dụ "+"
 * thành "%2B"), kể cả ảnh thu nhỏ.
 */
export function mediaUrlVariants(file: { filename?: string; sizes?: Record<string, { filename?: string }> } | null) {
  const names = [file?.filename, ...Object.values(file?.sizes || {}).map((s) => s?.filename)].filter(Boolean) as string[]
  return [...new Set(names.flatMap((n) => [n, encodeURI(n), encodeURIComponent(n)]).map((n) => `/api/media/file/${n}`))]
}

export async function countMediaUsage(payload: Payload, id: number) {
  const linked = await Promise.all([
    payload.count({ collection: 'products', where: { or: [{ image: { equals: id } }, { gallery: { in: [id] } }] } }),
    payload.count({ collection: 'projects', where: { image: { equals: id } } }),
    payload.count({ collection: 'posts', where: { or: [{ cover: { equals: id } }, { cardImage: { equals: id } }] } }),
  ])
  const file: any = await payload.findByID({ collection: 'media', id, depth: 0, disableErrors: true })
  const needles = mediaUrlVariants(file)
  if (!needles.length) return linked.reduce((sum, r) => sum + r.totalDocs, 0)

  const anyOf = (fields: string[]) => ({ or: fields.flatMap((field) => needles.map((needle) => ({ [field]: { contains: needle } }))) })
  const embedded = await Promise.all([
    payload.count({ collection: 'products', where: anyOf(['description']) }),
    payload.count({ collection: 'product-categories', where: anyOf(['description']) }),
    payload.count({ collection: 'posts', where: anyOf(['contentHtml', 'heroHtml', 'extraHtml', 'afterHtml', 'authorBoxHtml']) }),
    payload.count({ collection: 'pages', where: anyOf(['body', 'head', 'draft']) }),
  ])
  const looks = JSON.stringify(
    await Promise.all((['home', 'theme'] as const).map((slug) => payload.findGlobal({ slug, depth: 0 }))),
  ).toLowerCase()
  const inAppearance = needles.some((needle) => looks.includes(needle.toLowerCase())) ? 1 : 0
  return [...linked, ...embedded].reduce((sum, r) => sum + r.totalDocs, inAppearance)
}
