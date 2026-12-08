// Giao diện chung: logo, màu, phông, cỡ chữ và dòng chữ trên cùng. Dùng chung cho admin và website.
import { FONTS, fontStack } from '@/shared/html/rich-style'

export type Theme = {
  logo: string
  primary: string
  accent: string
  bodyFont: string
  headingFont: string
  textScale: number
  topbarLeft: string
  topbarRight: string
}

export const DEFAULT_LOGO = '/assets/enova-logo.png'
export const DEFAULT_THEME: Theme = {
  logo: '',
  primary: '#0f7a58',
  accent: '#f3bf53',
  bodyFont: 'bevietnam',
  headingFont: 'bevietnam',
  textScale: 100,
  topbarLeft: 'Tư vấn miễn phí',
  topbarRight: 'Hỗ trợ kỹ thuật',
}
export const TEXT_SCALES = [90, 95, 100, 105, 110, 115]

export const MEDIA_URL = /^(\/api\/media\/file\/|\/assets\/|https:\/\/)[^\s"'<>\\]*$/

export function normalizeTheme(input: unknown): Theme {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const hex = (key: 'primary' | 'accent', name: string) => {
    const v = String(raw[key] || DEFAULT_THEME[key])
      .trim()
      .toLowerCase()
    if (!/^#[0-9a-f]{6}$/.test(v)) throw new Error(`Giao diện: ${name} cần ở dạng mã màu 6 ký tự, ví dụ #0f7a58.`)
    return v
  }
  const font = (key: 'bodyFont' | 'headingFont') => (FONTS.some((f) => f.key === raw[key]) ? String(raw[key]) : DEFAULT_THEME[key])
  const logo = String(raw.logo || '').trim()
  if (logo && !MEDIA_URL.test(logo)) throw new Error('Giao diện: đường dẫn logo không hợp lệ.')
  const scale = Number(raw.textScale)
  const text = (key: 'topbarLeft' | 'topbarRight') => (raw[key] === undefined ? DEFAULT_THEME[key] : String(raw[key]).trim().slice(0, 80))
  return {
    logo,
    primary: hex('primary', 'màu chủ đạo'),
    accent: hex('accent', 'màu nhấn'),
    bodyFont: font('bodyFont'),
    headingFont: font('headingFont'),
    textScale: TEXT_SCALES.includes(scale) ? scale : 100,
    topbarLeft: text('topbarLeft'),
    topbarRight: text('topbarRight'),
  }
}

/** Có cần tạo lại CSS không (màu, phông hoặc cỡ chữ khác mặc định). */
export const needsCss = (t: Theme) =>
  t.primary !== DEFAULT_THEME.primary ||
  t.accent !== DEFAULT_THEME.accent ||
  t.bodyFont !== 'bevietnam' ||
  t.headingFont !== 'bevietnam' ||
  t.textScale !== 100

// ---------- Đổi màu ----------
type Rgb = [number, number, number]
const parseHex = (hex: string): Rgb => {
  const h = hex.slice(1)
  const full = h.length <= 4 ? [...h].map((c) => c + c).join('') : h
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb
}
function toHsl([r, g, b]: Rgb) {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    l = (max + min) / 2,
    d = max - min
  if (!d) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4)
  return { h, s, l }
}
function fromHsl(h: number, s: number, l: number): Rgb {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return [r, g, b].map((v) => Math.round((v + m) * 255)) as Rgb
}
export function luminance(rgb: Rgb) {
  const [r, g, b] = rgb.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// Hai họ màu của giao diện gốc: xanh lá (chủ đạo) và vàng (nhấn).
const FAMILIES = [
  { key: 'primary', from: 128, to: 195, minSat: 0.07 },
  { key: 'accent', from: 28, to: 56, minSat: 0.45 },
] as const

/**
 * Tạo hàm đổi màu. Mỗi màu thuộc một họ được đổi sắc độ theo màu mới nhưng GIỮ NGUYÊN độ sáng
 * cảm nhận, nên độ tương phản giữa chữ và nền không đổi dù chọn màu nào.
 */
export function recolorer(theme: Pick<Theme, 'primary' | 'accent'>) {
  const rules = FAMILIES.filter((f) => theme[f.key] !== DEFAULT_THEME[f.key]).map((f) => {
    const base = toHsl(parseHex(DEFAULT_THEME[f.key]))
    const target = toHsl(parseHex(theme[f.key]))
    return { ...f, shift: target.h - base.h, ratio: target.s / base.s }
  })
  return (rgb: Rgb): Rgb => {
    const color = toHsl(rgb)
    const rule = rules.find((r) => color.h >= r.from && color.h <= r.to && color.s >= r.minSat)
    if (!rule) return rgb
    const h = (color.h + rule.shift + 360) % 360
    const s = Math.min(1, Math.max(0, color.s * rule.ratio))
    const wanted = luminance(rgb)
    let low = 0,
      high = 1
    for (let i = 0; i < 22; i++) {
      const mid = (low + high) / 2
      if (luminance(fromHsl(h, s, mid)) < wanted) low = mid
      else high = mid
    }
    return fromHsl(h, s, (low + high) / 2)
  }
}

const toHex = (rgb: Rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('')

/** Đổi mọi mã màu #hex và rgb()/rgba() trong một đoạn CSS. */
export function recolorText(text: string, theme: Pick<Theme, 'primary' | 'accent'>) {
  const swap = recolorer(theme)
  return text
    .replace(/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})(?![0-9a-z_-])/gi, (hex) => {
      const rgb = parseHex(hex)
      const next = swap(rgb)
      if (next === rgb) return hex
      const alpha = hex.length === 9 ? hex.slice(7) : hex.length === 5 ? hex[4] + hex[4] : ''
      return toHex(next) + alpha
    })
    .replace(/(rgba?\(\s*)(\d+)(\s*,\s*)(\d+)(\s*,\s*)(\d+)/gi, (all, open, r, c1, g, c2, b) => {
      const rgb: Rgb = [Number(r), Number(g), Number(b)]
      const next = swap(rgb)
      return next === rgb ? all : `${open}${next[0]}${c1}${next[1]}${c2}${next[2]}`
    })
}

/** Biến đổi một file CSS theo giao diện đã chọn. */
export function themeCss(css: string, theme: Theme) {
  // Không đụng vào @font-face để các phông gốc vẫn được tải đúng tên.
  const faces: string[] = []
  let out = css.replace(/@font-face\s*\{[^}]*\}/g, (block) => `@@FACE${faces.push(block) - 1}@@`)
  out = recolorText(out, theme)
  const body = theme.bodyFont !== 'bevietnam' ? fontStack(theme.bodyFont) : undefined
  if (body) out = out.replace(/(["'])Be Vietnam Pro\1/g, body.replace(/, (sans-serif|serif)$/, ''))
  if (theme.textScale !== 100) {
    out = out.replace(
      /(?<![-\w])(font(?:-size)?\s*:)([^;}{]*)/g,
      (_, prop, value) =>
        prop +
        value.replace(
          /(\d*\.?\d+)(px|rem)/g,
          (__: string, n: string, unit: string) => `${Math.round(Number(n) * theme.textScale) / 100}${unit}`,
        ),
    )
  }
  return out.replace(/@@FACE(\d+)@@/g, (_, i) => faces[Number(i)])
}

/** CSS bổ sung (nạp sau cùng) cho phông tiêu đề. */
export function headingCss(theme: Theme) {
  if (theme.headingFont === theme.bodyFont) return ''
  const stack = fontStack(theme.headingFont)
  return `<style>h1,h2,h3,h4,h1 *,h2 *,.site-header .nav-link{font-family:${stack}!important}</style>`
}
