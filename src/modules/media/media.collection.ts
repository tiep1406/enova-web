import { type CollectionConfig } from 'payload'

import { refreshSiteCache, contentAccess } from '@/shared/payload/collection-helpers'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Hình ảnh', plural: 'Thư viện ảnh' },
  admin: { group: 'Nội dung' },
  access: { ...contentAccess, read: () => true },
  hooks: refreshSiteCache,
  upload: {
    staticDir: process.env.MEDIA_DIR || 'media',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'],
    adminThumbnail: 'thumb',
    focalPoint: true,
    imageSizes: [{ name: 'thumb', width: 400 }],
  },
  fields: [{ name: 'alt', label: 'Mô tả ảnh (alt)', type: 'text' }],
}
