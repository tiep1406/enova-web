// Bố cục trang chủ và giao diện chung. Nên sửa ở /admin/trang-chu và /admin/giao-dien.
import { APIError, type GlobalConfig } from 'payload'
import { canEditContent } from '@/modules/auth/access'
import { clearCache } from '@/shared/cache'
import { normalizeHome } from '@/modules/page-builder/blocks/model'
import { normalizeTheme } from '@/modules/appearance/theme'

function jsonGlobal(slug: string, label: string, field: string, normalize: (value: unknown) => unknown): GlobalConfig {
  return {
    slug,
    label,
    admin: { group: 'Hệ thống', description: 'Để trống sẽ dùng giao diện mặc định.' },
    access: { read: () => true, update: canEditContent },
    hooks: {
      beforeChange: [
        ({ data }) => {
          if (data[field] === null || data[field] === undefined) return data
          try {
            data[field] = normalize(data[field])
          } catch (err: any) {
            throw new APIError(err.message, 400, undefined, true)
          }
          return data
        },
      ],
      afterChange: [() => clearCache()],
    },
    fields: [{ name: field, label, type: 'json' }],
  }
}

export const Home = jsonGlobal('home', 'Bố cục trang chủ', 'blocks', normalizeHome)
export const ThemeSettings = jsonGlobal('theme', 'Giao diện', 'value', normalizeTheme)
