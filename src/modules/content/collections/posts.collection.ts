import { type CollectionConfig } from 'payload'

import { hasRole, isAdminField } from '@/modules/auth/access'
import { refreshSiteCache, contentAccess, slugify } from '@/shared/payload/collection-helpers'
import { cleanHtml } from '@/shared/html/sanitize'

export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Bài viết', plural: 'Bài viết' },
  admin: { group: 'Nội dung', useAsTitle: 'title', defaultColumns: ['title', 'category', '_status', 'publishedAt'] },
  defaultSort: '-publishedAt',
  versions: { drafts: true, maxPerDoc: 20 },
  access: contentAccess,
  hooks: {
    ...refreshSiteCache,
    beforeChange: [
      ({ data, originalDoc, req }) => {
        if (
          req.user &&
          !hasRole(req.user, 'admin') &&
          typeof data.contentHtml === 'string' &&
          data.contentHtml !== originalDoc?.contentHtml
        ) {
          data.contentHtml = cleanHtml(data.contentHtml)
        }
        // Phần banner nhập từ web cũ là HTML cố định. Khi đổi tiêu đề/mô tả/ảnh bìa
        // thì bỏ HTML cũ để banner được dựng lại từ dữ liệu mới.
        if (originalDoc?.heroHtml) {
          const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
          const changed =
            (data.title !== undefined && data.title !== originalDoc.title) ||
            (data.lead !== undefined && data.lead !== originalDoc.lead) ||
            (data.cover !== undefined && idOf(data.cover) !== idOf(originalDoc.cover))
          if (changed) {
            data.heroHtml = null
            data.caption = null
            data.seoTitle = null
            data.seoDescription = null
          }
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'title', label: 'Tiêu đề', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Nội dung',
          fields: [
            { name: 'lead', label: 'Đoạn mở đầu', type: 'textarea', required: true },
            { name: 'cover', label: 'Ảnh bìa', type: 'upload', relationTo: 'media' },
            {
              name: 'contentType',
              label: 'Kiểu soạn thảo',
              type: 'radio',
              defaultValue: 'richtext',
              options: [
                { label: 'Trình soạn thảo trực quan', value: 'richtext' },
                { label: 'Mã HTML', value: 'html' },
              ],
              admin: { layout: 'horizontal' },
            },
            { name: 'content', label: 'Nội dung bài viết', type: 'richText', admin: { condition: (data) => data.contentType !== 'html' } },
            {
              name: 'contentHtml',
              label: 'Nội dung HTML',
              type: 'code',
              admin: { language: 'html', condition: (data) => data.contentType === 'html' },
            },
          ],
        },
        {
          label: 'Thẻ danh sách',
          fields: [
            { name: 'cardTitle', label: 'Tiêu đề trên thẻ', type: 'text', admin: { description: 'Để trống sẽ dùng tiêu đề bài.' } },
            { name: 'excerpt', label: 'Tóm tắt trên thẻ', type: 'textarea', admin: { description: 'Để trống sẽ dùng đoạn mở đầu.' } },
            {
              name: 'cardImage',
              label: 'Ảnh trên thẻ',
              type: 'upload',
              relationTo: 'media',
              admin: { description: 'Để trống sẽ dùng ảnh bìa.' },
            },
          ],
        },
        {
          label: 'SEO',
          fields: [
            { name: 'seoTitle', label: 'Tiêu đề SEO', type: 'text' },
            { name: 'seoDescription', label: 'Mô tả SEO', type: 'textarea' },
          ],
        },
        {
          label: 'Nâng cao',
          description: 'Các khối HTML đi kèm bài viết. Để trống sẽ dùng mẫu mặc định.',
          fields: [
            { name: 'author', label: 'Tác giả', type: 'text', defaultValue: 'ENOVA' },
            { name: 'dateLine', label: 'Dòng ngày/tác giả tùy chỉnh', type: 'text' },
            { name: 'caption', label: 'Chú thích ảnh bìa', type: 'text' },
            {
              name: 'authorBoxHtml',
              access: { create: isAdminField, update: isAdminField },
              label: 'Hộp tác giả (cột phải)',
              type: 'code',
              admin: { language: 'html' },
            },
            {
              name: 'afterHtml',
              access: { create: isAdminField, update: isAdminField },
              label: 'Khối cam kết & nút cuối bài',
              type: 'code',
              admin: { language: 'html' },
            },
            {
              name: 'extraHtml',
              access: { create: isAdminField, update: isAdminField },
              label: 'Khối bổ sung dưới bài',
              type: 'code',
              admin: { language: 'html' },
            },
            {
              name: 'heroHtml',
              access: { create: isAdminField, update: isAdminField },
              label: 'Banner đầu trang',
              type: 'code',
              admin: { language: 'html' },
            },
          ],
        },
      ],
    },
    {
      name: 'slug',
      label: 'Đường dẫn (/kien-thuc/...)',
      type: 'text',
      unique: true,
      index: true,
      required: true,
      admin: { position: 'sidebar', description: 'Để trống sẽ tự tạo từ tiêu đề.' },
      hooks: { beforeValidate: [({ value, data }) => slugify(value || data?.title || '')] },
    },
    { name: 'category', label: 'Chuyên mục', type: 'text', defaultValue: 'Kiến thức', admin: { position: 'sidebar' } },
    {
      name: 'publishedAt',
      label: 'Ngày đăng',
      type: 'date',
      required: true,
      index: true,
      defaultValue: () => new Date().toISOString(),
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd/MM/yyyy HH:mm' },
        description: 'Chọn thời điểm tương lai để hẹn giờ đăng (bài phải ở trạng thái đã xuất bản).',
      },
    },
    { name: 'showInList', label: 'Hiện trong danh sách bài viết', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
  ],
}
