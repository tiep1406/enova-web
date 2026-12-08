import type { Field } from 'payload'

import { canEditContent, hasRole, isLoggedIn } from '@/modules/auth/access'
import { clearCache } from '@/shared/cache'
import { cleanHtml } from '@/shared/html/sanitize'

/** Xóa cache website mỗi khi nội dung thay đổi. */
export const refreshSiteCache = {
  afterChange: [() => clearCache()],
  afterDelete: [() => clearCache()],
}

/** Quyền chung của nội dung: đăng nhập để xem, quản trị viên và biên tập để sửa. */
export const contentAccess = {
  read: isLoggedIn,
  create: canEditContent,
  update: canEditContent,
  delete: canEditContent,
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** HTML do người không phải quản trị viên nhập phải được lọc trước khi lưu. */
export function sanitizeForNonAdmin(field: string) {
  return ({ data, originalDoc, req }: any) => {
    if (req.user && !hasRole(req.user, 'admin') && typeof data[field] === 'string' && data[field] !== originalDoc?.[field]) {
      data[field] = cleanHtml(data[field])
    }
    return data
  }
}

export const orderField: Field = {
  name: 'order',
  label: 'Thứ tự hiển thị',
  type: 'number',
  defaultValue: 100,
  admin: { position: 'sidebar', description: 'Số nhỏ hiển thị trước.' },
}
