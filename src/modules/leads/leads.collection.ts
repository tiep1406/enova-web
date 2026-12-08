import { type CollectionConfig } from 'payload'

import { canHandleLeads, hideUnless, isAdmin } from '@/modules/auth/access'

export const CustomerLeads: CollectionConfig = {
  slug: 'customer-leads',
  labels: { singular: 'Khách đăng ký', plural: 'Khách đăng ký' },
  admin: {
    group: 'Kinh doanh',
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'status', 'type', 'assignee', 'createdAt'],
    listSearchableFields: ['name', 'phone', 'location'],
    hidden: hideUnless('admin', 'sales'),
  },
  defaultSort: '-createdAt',
  access: { read: canHandleLeads, create: canHandleLeads, update: canHandleLeads, delete: isAdmin },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', label: 'Họ và tên', type: 'text', required: true },
        { name: 'phone', label: 'Số điện thoại', type: 'text', required: true, index: true },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'location', label: 'Khu vực công trình', type: 'text' },
        { name: 'type', label: 'Loại công trình', type: 'text' },
      ],
    },
    { name: 'message', label: 'Nội dung khách gửi', type: 'textarea' },
    { name: 'notes', label: 'Ghi chú chăm sóc', type: 'textarea' },
    {
      name: 'status',
      label: 'Trạng thái',
      type: 'select',
      defaultValue: 'new',
      required: true,
      index: true,
      admin: { position: 'sidebar', components: { Cell: '/modules/leads/components/StatusCell#StatusCell' } },
      options: [
        { label: 'Mới', value: 'new' },
        { label: 'Đã gọi', value: 'contacted' },
        { label: 'Đã khảo sát', value: 'surveyed' },
        { label: 'Đã báo giá', value: 'quoted' },
        { label: 'Đã chốt', value: 'won' },
        { label: 'Không thành công', value: 'lost' },
      ],
    },
    { name: 'assignee', label: 'Người phụ trách', type: 'relationship', relationTo: 'users', admin: { position: 'sidebar' } },
    {
      name: 'followUpAt',
      label: 'Hẹn liên hệ lại',
      type: 'date',
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd/MM/yyyy HH:mm' } },
    },
    { name: 'source', label: 'Nguồn', type: 'text', admin: { position: 'sidebar', readOnly: true } },
  ],
}
