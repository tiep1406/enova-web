// Số liệu đang áp dụng của công cụ ước tính. CHỈ dùng ở máy chủ (có giá nhập và hệ số lời).
import { getClient } from '@/shared/payload/client'
import { cached } from '@/shared/cache'
import { DEFAULT_CONFIG } from './defaults'
import { EDITABLE, normalizeCalc, pickEditable, type CalcSettings } from './settings'

export { DEFAULT_CONFIG }

export const defaultSettings = () => pickEditable(DEFAULT_CONFIG)

/** Số liệu đã lưu trong admin, hoặc null nếu đang dùng số liệu gốc. */
export async function savedSettings(): Promise<CalcSettings | null> {
  const saved = ((await (await getClient()).findGlobal({ slug: 'calc', depth: 0 })) as any)?.data
  return saved ? (saved as CalcSettings) : null
}

export const withSettings = (settings: CalcSettings) => ({
  ...DEFAULT_CONFIG,
  ...Object.fromEntries(EDITABLE.map((key) => [key, settings[key]])),
})

export const getCalcConfig = () =>
  cached('calc-config', async () => {
    const saved = await savedSettings()
    if (!saved) return DEFAULT_CONFIG
    try {
      return withSettings(normalizeCalc(saved, defaultSettings()))
    } catch (err) {
      // Số liệu hỏng thì công cụ vẫn chạy bằng số liệu gốc, không làm sập trang.
      console.error('Bảng giá đã lưu không hợp lệ, đang dùng số liệu gốc:', err)
      return DEFAULT_CONFIG
    }
  })
