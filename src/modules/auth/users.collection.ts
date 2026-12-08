import { type CollectionConfig } from 'payload'

import { adminOrSelf, isAdmin, isAdminField, isLoggedIn } from '@/modules/auth/access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Tài khoản', plural: 'Tài khoản' },
  auth: { maxLoginAttempts: 5, lockTime: 10 * 60 * 1000 },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'email', 'role'], group: 'Hệ thống' },
  access: { read: isLoggedIn, create: isAdmin, update: adminOrSelf, delete: isAdmin },
  fields: [
    { name: 'name', label: 'Họ tên', type: 'text', required: true },
    {
      name: 'role',
      label: 'Vai trò',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      access: { update: isAdminField },
      options: [
        { label: 'Quản trị viên', value: 'admin' },
        { label: 'Biên tập nội dung', value: 'editor' },
        { label: 'Kinh doanh', value: 'sales' },
      ],
    },
  ],
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        // Tài khoản đầu tiên luôn là quản trị viên.
        if (operation === 'create' && (await req.payload.count({ collection: 'users', req })).totalDocs === 0) {
          data.role = 'admin'
        }
        return data
      },
    ],
  },
}
