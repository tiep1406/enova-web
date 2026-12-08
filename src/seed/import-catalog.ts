// Nhập sản phẩm, danh mục, tin tức và dự án từ web cũ của ENOVA (seed/catalog).
// Ảnh được tải về thư viện ảnh của web mới. Chạy lại được nhiều lần: mục đã có sẽ bỏ qua.
//   docker compose exec web node_modules/.bin/payload run src/seed/import-catalog.ts
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'
import sharp from 'sharp'
import config from '@/payload.config'

const read = (name: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'seed/catalog', name + '.json'), 'utf8'))
const limit = Number(process.env.IMPORT_LIMIT || 0) // chỉ để chạy thử
const repair = process.env.IMPORT_REPAIR === '1'
const take = <T,>(list: T[]) => (limit ? list.slice(0, limit) : list)

async function pool<T>(items: T[], size: number, work: (item: T, index: number) => Promise<void>) {
  let next = 0
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++
        await work(items[i], i)
      }
    }),
  )
}

const payload = await getPayload({ config })
const failed: string[] = []

// ---------- Ảnh ----------
const media = new Map<string, { id: number; url: string }>()
for (let page = 1; ; page++) {
  const res = await payload.find({ collection: 'media', where: { filename: { like: 'ct-' } }, limit: 500, page, depth: 0 })
  for (const m of res.docs as any[]) media.set(String(m.filename).split('.')[0], { id: m.id, url: m.url })
  if (!res.hasNextPage) break
}

const pending = new Map<string, Promise<{ id: number; url: string } | null>>()
function image(url: string, alt: string) {
  const key = 'ct-' + crypto.createHash('sha1').update(url).digest('hex').slice(0, 16)
  const done = media.get(key)
  if (done) return Promise.resolve(done)
  let job = pending.get(key)
  if (!job) {
    job = download(url, key, alt).catch((err) => {
      failed.push(`${url} :: ${err.message}`)
      return null
    })
    pending.set(key, job)
  }
  return job
}

async function download(url: string, key: string, alt: string) {
  let buffer: Buffer | null = null
  for (let attempt = 1; !buffer; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30_000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; site-migration)' } })
      if (!res.ok) throw Object.assign(new Error('HTTP ' + res.status), { permanent: res.status < 500 })
      if (!/^(image\/|application\/octet-stream)/.test(res.headers.get('content-type') || '')) throw Object.assign(new Error('không phải ảnh'), { permanent: true })
      buffer = Buffer.from(await res.arrayBuffer())
    } catch (err: any) {
      if (err.permanent || attempt >= 3) throw err
      await new Promise((r) => setTimeout(r, 1000 * attempt))
    }
  }
  if (buffer.length > 25_000_000) throw new Error('ảnh quá lớn')
  // Chuẩn hóa về WebP, cạnh dài tối đa 1600px để tiết kiệm dung lượng.
  const data = await sharp(buffer, { animated: false }).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()
  const doc: any = await payload.create({ collection: 'media', data: { alt: alt.slice(0, 250) }, file: { data, mimetype: 'image/webp', name: key + '.webp', size: data.length } })
  const item = { id: doc.id as number, url: doc.url as string }
  media.set(key, item)
  return item
}

/** Tải ảnh nằm trong HTML và đổi sang đường dẫn trên web mới; ảnh không tải được thì bỏ. */
async function localize(html: string, alt: string) {
  const tags = [...new Set(html.match(/<img\b[^>]*>/g) || [])]
  for (const tag of tags) {
    const src = tag.match(/\ssrc="([^"]+)"/)?.[1]?.replace(/&amp;/g, '&')
    const item = src && /^https?:/.test(src) ? await image(src, alt) : null
    html = html.split(tag).join(item ? tag.replace(/\ssrc="[^"]+"/, () => ` src="${item.url}"`) : '')
  }
  return html
}

let fallback: number | null = null
async function fallbackImage() {
  if (fallback) return fallback
  const found = media.get('ct-logo')
  if (found) return (fallback = found.id)
  const data = await sharp(path.join(process.cwd(), 'public/assets/enova-logo.png')).webp().toBuffer()
  const doc: any = await payload.create({ collection: 'media', data: { alt: 'ENOVA' }, file: { data, mimetype: 'image/webp', name: 'ct-logo.webp', size: data.length } })
  return (fallback = doc.id as number)
}

const existing = async (collection: 'products' | 'product-categories' | 'posts', field: string) => {
  const map = new Map<string, number>()
  const res = await payload.find({ collection, limit: 10_000, depth: 0, draft: collection === 'posts', select: { [field]: true } as any })
  for (const d of res.docs as any[]) if (d[field]) map.set(d[field], d.id)
  return map
}

// ---------- Danh mục ----------
const categoryIds = await existing('product-categories', 'slug')
for (const c of read('categories') as any[]) {
  if (categoryIds.has(c.slug)) continue
  const doc = await payload.create({ collection: 'product-categories', data: { title: c.title, slug: c.slug, description: await localize(c.description, c.title), visible: true } })
  categoryIds.set(c.slug, doc.id as number)
}
payload.logger.info(`Danh mục: ${categoryIds.size}`)

// Nhóm chính của sản phẩm cũng là một danh mục, hiện ở hàng nút lọc trang Sản phẩm.
const groupIds = new Map<string, number>()
for (const [i, title] of [...new Set((read('products') as any[]).map((p) => p.category as string))].entries()) {
  const found: any = (await payload.find({ collection: 'product-categories', where: { title: { equals: title } }, sort: 'id', limit: 1, depth: 0 })).docs[0]
  const doc: any = found || (await payload.create({ collection: 'product-categories', data: { title, slug: '', visible: true, inFilter: true, filterOrder: i + 1 } }))
  groupIds.set(title, doc.id)
}

// ---------- Sản phẩm ----------
const productSlugs = await existing('products', 'slug')
const products = take(read('products') as any[]).filter((p) => !productSlugs.has(p.slug))
let count = 0
await pool(products, 4, async (p) => {
  try {
    const images: number[] = []
    for (const src of p.images) {
      const item = await image(src, p.name)
      if (item) images.push(item.id)
    }
    const description = await localize(p.description, p.name)
    await payload.create({
      collection: 'products',
      data: {
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        productType: p.productType,
        categories: [...new Set([groupIds.get(p.category), ...p.categories.map((s: string) => categoryIds.get(s))])].filter(Boolean),
        price: p.price,
        priceValue: p.priceValue,
        comparePrice: p.comparePrice,
        variants: p.variants,
        image: images[0] || (await fallbackImage()),
        gallery: images.slice(1),
        description,
        visible: true,
        order: p.order,
      } as any,
    })
  } catch (err: any) {
    failed.push(`sản phẩm ${p.slug} :: ${err.message} ${JSON.stringify(err.data?.errors || '')}`)
  }
  if (++count % 50 === 0) payload.logger.info(`Sản phẩm: ${count}/${products.length}`)
})
payload.logger.info(`Sản phẩm: đã xử lý ${count}`)

// Tải lại ảnh lỗi tạm thời và cập nhật mô tả theo bộ dữ liệu mới nhất.
if (repair) {
  let updated = 0
  await pool(take(read('products') as any[]).filter((p) => productSlugs.has(p.slug)), 4, async (p) => {
    const id = productSlugs.get(p.slug)!
    const current: any = await payload.findByID({ collection: 'products', id, depth: 1 })
    const images: number[] = []
    for (const src of p.images) {
      const item = await image(src, p.name)
      if (item) images.push(item.id)
    }
    const description = await localize(p.description, p.name)
    const had = [current.image, ...(current.gallery || [])].map((m: any) => m?.id ?? m)
    const want = images.length ? images : had
    if (description === (current.description || '') && JSON.stringify(want) === JSON.stringify(had)) return
    await payload.update({ collection: 'products', id, data: { description, image: want[0], gallery: want.slice(1) } as any })
    updated++
  })
  payload.logger.info(`Sản phẩm được cập nhật lại: ${updated}`)
}

// ---------- Tin tức và dự án ----------
const postSlugs = await existing('posts', 'slug')
const posts = take(read('posts') as any[])
for (const p of posts) {
  if (postSlugs.has(p.slug)) {
    if (repair) {
      const id = postSlugs.get(p.slug)!
      const current: any = await payload.findByID({ collection: 'posts', id, depth: 0 })
      const contentHtml = await localize(p.contentHtml, p.title)
      if (contentHtml !== current.contentHtml || p.lead !== current.lead) await payload.update({ collection: 'posts', id, data: { contentHtml, lead: p.lead, excerpt: p.lead, _status: 'published' } })
    }
    continue
  }
  try {
    const cover = p.cover ? await image(p.cover, p.title) : null
    await payload.create({
      collection: 'posts',
      data: {
        title: p.title,
        slug: p.slug,
        _status: 'published',
        publishedAt: p.publishedAt,
        category: p.category,
        showInList: true,
        lead: p.lead,
        excerpt: p.lead,
        cover: cover?.id,
        contentType: 'html',
        contentHtml: await localize(p.contentHtml, p.title),
        author: 'ENOVA',
      },
    })
  } catch (err: any) {
    failed.push(`bài ${p.slug} :: ${err.message} ${JSON.stringify(err.data?.errors || '')}`)
  }
}

const projectTitles = new Set(((await payload.find({ collection: 'projects', limit: 1000, depth: 0 })).docs as any[]).map((d) => d.title))
const projectPosts = posts.filter((p) => p.category === 'Dự án').sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
for (const [i, p] of projectPosts.entries()) {
  if (projectTitles.has(p.title)) continue
  const cover = p.cover ? await image(p.cover, p.title) : null
  await payload.create({
    collection: 'projects',
    data: { title: p.title, type: p.projectType, label: 'Dự án ENOVA', summary: p.lead, image: cover?.id || (await fallbackImage()), imageAlt: p.title, link: `/kien-thuc/${p.slug}`, linkText: 'Xem dự án →', visible: true, order: i + 1 },
  })
}

const totals = await Promise.all((['products', 'product-categories', 'posts', 'projects', 'media'] as const).map(async (c) => `${c}=${(await payload.count({ collection: c })).totalDocs}`))
payload.logger.info('Tổng sau khi nhập: ' + totals.join(' '))
fs.writeFileSync(path.join(process.env.MEDIA_DIR || 'media', '_import-errors.txt'), failed.join('\n'))
payload.logger.info(`Lỗi: ${failed.length}`)
for (const line of failed.slice(0, 15)) payload.logger.warn(line)
process.exit(0)
