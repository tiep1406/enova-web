import fs from 'node:fs'
import path from 'node:path'
import type { Payload } from 'payload'

// Nạp dữ liệu từ web gốc vào cơ sở dữ liệu trống.
export async function seed(payload: Payload) {
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD && (await payload.count({ collection: 'users' })).totalDocs === 0) {
    await payload.create({
      collection: 'users',
      data: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD, name: 'Quản trị viên', role: 'admin' },
    })
    payload.logger.info('Đã tạo tài khoản quản trị.')
  }

  if ((await payload.count({ collection: 'pages' })).totalDocs > 0) return
  payload.logger.info('Đang nạp dữ liệu ban đầu...')
  const data = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'seed/data.json'), 'utf8'))

  const uploaded = new Map<string, number>()
  const image = async (src: string | null | undefined, alt: string) => {
    if (!src) return undefined
    const found = uploaded.get(src)
    if (found) return found
    const filePath = path.join(process.cwd(), 'public', src)
    // Dùng lại bản ghi nếu lần nạp trước bị ngắt giữa chừng.
    const existing = (await payload.find({ collection: 'media', where: { filename: { equals: path.basename(filePath) } }, limit: 1 })).docs[0]
    const doc = existing || (await payload.create({ collection: 'media', data: { alt }, filePath }))
    uploaded.set(src, doc.id as number)
    return doc.id as number
  }

  // Chạy đến đây nghĩa là chưa nạp xong lần nào: xóa phần nạp dở để làm lại.
  for (const c of ['posts', 'products', 'projects'] as const) await payload.delete({ collection: c, where: { id: { exists: true } } })

  for (const p of data.products) {
    await payload.create({
      collection: 'products',
      data: {
        name: p.name,
        price: p.price,
        priceUnit: p.priceUnit,
        image: (await image(p.image, p.name))!,
        specs: p.specs.map((text: string) => ({ text })),
        link: p.link,
        stockLabel: p.stockLabel,
        hasVideo: p.hasVideo,
        visible: true,
        order: p.order,
      },
    })
  }

  for (const p of data.projects) {
    await payload.create({
      collection: 'projects',
      data: {
        title: p.title,
        type: p.type,
        label: p.label,
        summary: p.summary,
        image: (await image(p.image, p.imageAlt))!,
        imageAlt: p.imageAlt,
        link: p.link,
        linkText: p.linkText,
        visible: true,
        order: p.order,
      },
    })
  }

  // Giữ đúng thứ tự xuất hiện khi nhiều bài cùng ngày.
  for (const [i, p] of data.posts.entries()) {
    const [d, m, y] = p.date.split('/').map(Number)
    await payload.create({
      collection: 'posts',
      data: {
        title: p.title,
        slug: p.path.split('/').pop(),
        _status: 'published',
        publishedAt: new Date(Date.UTC(y, m - 1, d, 2, 0, 0) - i * 1000).toISOString(),
        category: p.category,
        showInList: p.showInList,
        lead: p.lead,
        cover: await image(p.coverImage, p.title),
        cardImage: await image(p.cardImage, p.cardTitle),
        cardTitle: p.cardTitle,
        excerpt: p.excerpt,
        contentType: 'html',
        contentHtml: p.contentHtml,
        author: p.author,
        dateLine: p.dateLine,
        caption: p.caption,
        authorBoxHtml: p.authorBoxHtml,
        afterHtml: p.afterHtml,
        extraHtml: p.extraHtml,
        heroHtml: p.heroHtml,
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
      },
    })
  }

  // Trang được nạp sau cùng.
  for (const p of data.pages) {
    await payload.create({
      collection: 'pages',
      data: {
        title: p.title,
        path: p.path,
        description: p.description,
        body: p.body,
        // Bỏ điểm đánh giá khai sẵn trong JSON-LD vì trang không hiển thị đánh giá nào.
        head: p.head.replace(/,"aggregateRating":\{[^}]*\}/g, ''),
      },
    })
  }
  payload.logger.info('Nạp dữ liệu xong.')
}
