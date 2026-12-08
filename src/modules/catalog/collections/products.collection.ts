import { type CollectionConfig } from 'payload'

import { refreshSiteCache, contentAccess, slugify, sanitizeForNonAdmin, orderField } from '@/shared/payload/collection-helpers'

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Sản phẩm', plural: 'Sản phẩm' },
  admin: { group: 'Nội dung', useAsTitle: 'name', defaultColumns: ['name', 'categories', 'price', 'visible', 'order'] },
  defaultSort: 'order',
  access: contentAccess,
  hooks: { ...refreshSiteCache, beforeChange: [sanitizeForNonAdmin('description')] },
  fields: [
    { name: 'name', label: 'Tên sản phẩm', type: 'text', required: true, unique: true },
    {
      name: 'slug',
      label: 'Đường dẫn (/sp/...)',
      type: 'text',
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Để trống sẽ tự tạo từ tên.' },
      hooks: { beforeValidate: [({ value, data }) => slugify(value || data?.name || '') || undefined] },
    },
    { name: 'brand', label: 'Thương hiệu', type: 'text', index: true },
    { name: 'productType', label: 'Loại sản phẩm', type: 'text' },
    { name: 'categories', label: 'Danh mục', type: 'relationship', relationTo: 'product-categories', hasMany: true },
    { name: 'priceValue', label: 'Giá (số)', type: 'number', defaultValue: 0 },
    { name: 'comparePrice', label: 'Giá gốc trước khuyến mãi (số)', type: 'number', defaultValue: 0 },
    { name: 'gallery', label: 'Bộ ảnh', type: 'upload', relationTo: 'media', hasMany: true },
    { name: 'description', label: 'Mô tả chi tiết (HTML)', type: 'code', admin: { language: 'html' } },
    {
      name: 'variants',
      label: 'Phiên bản',
      type: 'array',
      fields: [
        { name: 'label', label: 'Tên', type: 'text', required: true },
        { name: 'price', label: 'Giá hiển thị', type: 'text' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'price', label: 'Giá hiển thị', type: 'text', admin: { description: 'Để trống sẽ hiện "Liên hệ báo giá".' } },
        { name: 'priceUnit', label: 'Đơn vị giá', type: 'text', admin: { placeholder: '/ Tấm' } },
      ],
    },
    { name: 'image', label: 'Ảnh sản phẩm', type: 'upload', relationTo: 'media', required: true },
    {
      name: 'specs',
      label: 'Thông số nổi bật',
      type: 'array',
      labels: { singular: 'Dòng', plural: 'Dòng' },
      fields: [{ name: 'text', label: 'Nội dung', type: 'text', required: true }],
    },
    {
      name: 'link',
      label: 'Đường dẫn "Xem chi tiết" tùy chỉnh',
      type: 'text',
      admin: { description: 'Để trống sẽ mở trang chi tiết sản phẩm.' },
    },
    { name: 'stockLabel', label: 'Nhãn kho', type: 'text', admin: { description: 'Để trống để ẩn nhãn.' } },
    { name: 'hasVideo', label: 'Có video đánh giá', type: 'checkbox', defaultValue: false },
    { name: 'visible', label: 'Hiển thị trên web', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    orderField,
  ],
}
