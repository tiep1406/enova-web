import { type CollectionConfig } from 'payload'

import { refreshSiteCache, contentAccess, orderField } from '@/shared/payload/collection-helpers'
import { PROJECT_TYPES } from '@/modules/content/constants'

export const Projects: CollectionConfig = {
  slug: 'projects',
  labels: { singular: 'Dự án', plural: 'Dự án' },
  admin: { group: 'Nội dung', useAsTitle: 'title', defaultColumns: ['title', 'type', 'label', 'visible', 'order'] },
  defaultSort: 'order',
  access: contentAccess,
  hooks: refreshSiteCache,
  fields: [
    { name: 'title', label: 'Tên dự án', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        { name: 'type', label: 'Nhóm lọc', type: 'select', required: true, options: PROJECT_TYPES },
        { name: 'label', label: 'Nhãn nhỏ trên thẻ', type: 'text' },
      ],
    },
    { name: 'summary', label: 'Mô tả ngắn', type: 'textarea', required: true },
    { name: 'image', label: 'Ảnh', type: 'upload', relationTo: 'media', required: true },
    { name: 'imageAlt', label: 'Mô tả ảnh', type: 'text' },
    {
      type: 'row',
      fields: [
        { name: 'link', label: 'Đường dẫn khi bấm', type: 'text', defaultValue: '/du-an' },
        { name: 'linkText', label: 'Chữ trên nút', type: 'text', defaultValue: 'Xem giải pháp →' },
      ],
    },
    { name: 'visible', label: 'Hiển thị trên web', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    orderField,
  ],
}
