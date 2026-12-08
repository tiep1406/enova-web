import { APIError, type GlobalConfig } from 'payload'
import { canEditContent } from '@/modules/auth/access'
import { clearCache } from '@/shared/cache'
import { normalizeMenu } from '@/modules/appearance/menu'

export const Menu: GlobalConfig = {
  slug: 'menu',
  label: 'Menu website',
  admin: { group: 'Hệ thống', description: 'Nên sửa ở /admin/menu. Để trống sẽ dùng menu mặc định.' },
  access: { read: () => true, update: canEditContent },
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (data.items === null || data.items === undefined) return data
        try {
          data.items = normalizeMenu(data.items)
        } catch (err: any) {
          throw new APIError(err.message, 400, undefined, true)
        }
        return data
      },
    ],
    afterChange: [() => clearCache()],
  },
  fields: [{ name: 'items', label: 'Các mục menu', type: 'json' }],
}
