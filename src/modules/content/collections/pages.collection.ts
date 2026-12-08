import { APIError, type CollectionConfig } from 'payload'

import { hasRole, isAdmin, isLoggedIn } from '@/modules/auth/access'
import { refreshSiteCache } from '@/shared/payload/collection-helpers'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Trang', plural: 'Trang nội dung' },
  admin: {
    group: 'Nội dung',
    useAsTitle: 'title',
    defaultColumns: ['title', 'path', 'updatedAt'],
    listSearchableFields: ['title', 'path'],
  },
  versions: { maxPerDoc: 50 },
  // Trang là HTML thô chạy trên website nên chỉ quản trị viên được tạo, sửa, xóa. Không ai xóa được trang chủ.
  access: {
    read: isLoggedIn,
    create: isAdmin,
    update: isAdmin,
    delete: ({ req }) => (hasRole(req.user, 'admin') ? { path: { not_equals: '/' } } : false),
  },
  hooks: {
    ...refreshSiteCache,
    beforeChange: [
      ({ data, originalDoc }) => {
        if (originalDoc?.path === '/' && data.path !== undefined && data.path !== '/')
          throw new APIError('Không đổi được đường dẫn của trang chủ.', 400, undefined, true)
        return data
      },
    ],
  },
  fields: [
    { name: 'title', label: 'Tiêu đề SEO', type: 'text', required: true },
    {
      name: 'path',
      label: 'Đường dẫn',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { position: 'sidebar', placeholder: '/gioi-thieu' },
    },
    // Bản nháp của trình sửa trực quan; website không đọc trường này.
    { name: 'draft', type: 'textarea', admin: { hidden: true } },
    { name: 'description', label: 'Mô tả SEO', type: 'textarea' },
    {
      name: 'body',
      label: 'Nội dung trang (HTML)',
      type: 'code',
      required: true,
      admin: {
        language: 'html',
        editorOptions: { wordWrap: 'on' },
        description: 'Các mã {{PRODUCTS:...}}, {{PROJECTS}}, {{POSTS:...}} sẽ được thay bằng dữ liệu từ admin. Không xóa các mã này.',
      },
    },
    {
      name: 'head',
      label: 'Thẻ <head> (nâng cao)',
      type: 'code',
      access: { update: ({ req }) => hasRole(req.user, 'admin') },
      admin: { language: 'html', editorOptions: { wordWrap: 'on' } },
    },
  ],
}
