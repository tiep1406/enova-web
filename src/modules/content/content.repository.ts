/** Repository của nội dung biên tập: trang, bài viết, dự án. Kết quả được cache ngắn hạn. */
import type { Where } from 'payload'

import { cached } from '@/shared/cache'
import { getClient } from '@/shared/payload/client'

/** Chỉ bài đã xuất bản và đã đến giờ đăng. */
const published = (): Where[] => [{ _status: { equals: 'published' } }, { publishedAt: { less_than_equal: new Date().toISOString() } }]

export const findPageByPath = (path: string) =>
  cached(
    'page:' + path,
    async () =>
      (await (await getClient()).find({ collection: 'pages', where: { path: { equals: path } }, limit: 1, depth: 0 })).docs[0] as any,
  )

export const listPageSummaries = async () =>
  (await (await getClient()).find({ collection: 'pages', limit: 1000, depth: 0, select: { path: true, updatedAt: true } })).docs as any[]

export const findPostBySlug = (slug: string) =>
  cached(
    'post:' + slug,
    async () =>
      (
        await (
          await getClient()
        ).find({ collection: 'posts', where: { and: [{ slug: { equals: slug } }, ...published()] }, limit: 1, depth: 2 })
      ).docs[0] as any,
  )

export const listPublishedPosts = () =>
  cached('posts', async () => {
    const result = await (
      await getClient()
    ).find({
      collection: 'posts',
      where: { and: published() },
      sort: '-publishedAt',
      limit: 1000,
      depth: 1,
      select: {
        title: true,
        slug: true,
        lead: true,
        excerpt: true,
        cardTitle: true,
        cardImage: true,
        cover: true,
        category: true,
        publishedAt: true,
        showInList: true,
      },
    })
    return result.docs as any[]
  })

export const listVisibleProjects = () =>
  cached(
    'projects',
    async () =>
      (
        await (
          await getClient()
        ).find({ collection: 'projects', where: { visible: { equals: true } }, sort: ['order', 'createdAt'], limit: 500, depth: 1 })
      ).docs as any[],
  )
