import { type CollectionConfig } from 'payload'

import { refreshSiteCache, contentAccess, slugify, sanitizeForNonAdmin } from '@/shared/payload/collection-helpers'

export const ProductCategories: CollectionConfig = {
  slug: 'product-categories',
  labels: { singular: 'Danh mục sản phẩm', plural: 'Danh mục sản phẩm' },
  admin: { group: 'Nội dung', useAsTitle: 'title', defaultColumns: ['title', 'slug', 'visible'] },
  defaultSort: 'title',
  access: contentAccess,
  hooks: { ...refreshSiteCache, beforeChange: [sanitizeForNonAdmin('description')] },
  fields: [
    { name: 'title', label: 'Tên danh mục', type: 'text', required: true },
    {
      name: 'slug',
      label: 'Đường dẫn (/danh-muc/...)',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      hooks: { beforeValidate: [({ value, data }) => slugify(value || data?.title || '')] },
    },
    { name: 'description', label: 'Mô tả (HTML)', type: 'code', admin: { language: 'html' } },
    { name: 'visible', label: 'Hiển thị trên web', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    {
      name: 'inFilter',
      label: 'Hiện ở hàng nút lọc trang Sản phẩm',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'filterOrder',
      label: 'Thứ tự nút lọc',
      type: 'number',
      defaultValue: 100,
      admin: { position: 'sidebar', description: 'Số nhỏ đứng trước.' },
    },
  ],
}
