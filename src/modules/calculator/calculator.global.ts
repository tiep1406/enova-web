// Số liệu đầu vào của công cụ ước tính. Có GIÁ NHẬP và hệ số lời nên chỉ quản trị viên được đọc.
// Nên sửa ở /admin/bang-gia.
import { APIError, type GlobalConfig } from 'payload'
import { hasRole, isAdmin } from '@/modules/auth/access'
import { defaultSettings } from './repository'
import { normalizeCalc } from './settings'
import { clearCache } from '@/shared/cache'

export const Calc: GlobalConfig = {
  slug: 'calc',
  label: 'Bảng giá công cụ tính',
  admin: { group: 'Hệ thống', hidden: ({ user }: any) => !hasRole(user, 'admin') },
  access: { read: isAdmin, update: isAdmin, readVersions: isAdmin },
  versions: { max: 50 },
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (data.data === null || data.data === undefined) return data
        try {
          data.data = normalizeCalc(data.data, defaultSettings())
        } catch (err: any) {
          throw new APIError(err.message, 400, undefined, true)
        }
        return data
      },
    ],
    afterChange: [() => clearCache()],
  },
  fields: [{ name: 'data', label: 'Số liệu', type: 'json' }],
}
