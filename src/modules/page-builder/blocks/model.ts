// Bố cục trang chủ theo khối. Dùng chung cho admin và website.
import { HREF } from '@/modules/appearance/menu'
import { MEDIA_URL } from '@/modules/appearance/theme'

export type Slide = {
  image: string
  mobileImage?: string
  eyebrow?: string
  title?: string
  text?: string
  buttonText?: string
  link?: string
}
export type Banner = { image: string; caption?: string; title?: string; buttonText?: string; link?: string }
export type ProductSource = 'newest' | 'sale' | 'category' | 'manual'

type Base = { id: string; hidden?: boolean }
export type SectionBlock = Base & { type: 'section'; key: string }
export type SliderBlock = Base & { type: 'slider'; seconds: number; slides: Slide[] }
export type BannersBlock = Base & { type: 'banners'; title?: string; columns: 2 | 3 | 4; items: Banner[] }
export type ProductsBlock = Base & {
  type: 'products'
  title: string
  source: ProductSource
  categoryId?: number
  productIds: number[]
  limit: number
  buttonText?: string
}
export type AboutBlock = Base & {
  type: 'about'
  title: string
  text: string
  image: string
  imageRight?: boolean
  buttonText?: string
  link?: string
}
export type HomeBlock = SectionBlock | SliderBlock | BannersBlock | ProductsBlock | AboutBlock

export const BLOCK_NAMES: Record<HomeBlock['type'], string> = {
  section: 'Phần có sẵn',
  slider: 'Banner slider',
  banners: 'Nhóm banner',
  products: 'Nhóm sản phẩm',
  about: 'Giới thiệu (ảnh và chữ)',
}
export const MAX_BLOCKS = 40
export const MAX_SLIDES = 8
export const MAX_BANNERS = 12
export const MAX_PRODUCTS = 20

const clip = (v: unknown, max: number) =>
  String(v ?? '')
    .trim()
    .slice(0, max)

/** Kiểm tra và làm sạch bố cục trước khi lưu. Ném lỗi bằng tiếng Việt. */
export function normalizeHome(input: unknown): HomeBlock[] {
  if (!Array.isArray(input)) throw new Error('Trang chủ: dữ liệu không hợp lệ.')
  if (input.length > MAX_BLOCKS) throw new Error(`Trang chủ: tối đa ${MAX_BLOCKS} khối.`)
  const seen = new Set<string>()
  const blocks = input.map((raw: any, index) => {
    const name = `Khối ${index + 1} (${BLOCK_NAMES[raw?.type as HomeBlock['type']] || 'không rõ loại'})`
    const fail = (message: string): never => {
      throw new Error(`${name}: ${message}`)
    }
    let id = clip(raw?.id, 40).replace(/[^\w-]/g, '') || `b${index}`
    while (seen.has(id)) id += 'x'
    seen.add(id)
    const base = { id, ...(raw?.hidden ? { hidden: true } : {}) }
    const image = (v: unknown, required: boolean, what = 'ảnh') => {
      const s = clip(v, 500)
      if (!s) return required ? fail(`chưa chọn ${what}.`) : ''
      return MEDIA_URL.test(s) ? s : fail(`đường dẫn ${what} không hợp lệ.`)
    }
    const link = (v: unknown) => {
      const s = clip(v, 300)
      return !s || HREF.test(s) ? s : fail(`đường dẫn “${s}” không hợp lệ. Ví dụ đúng: /lien-he hoặc https://…`)
    }
    const list = (v: unknown, max: number, what: string): any[] => {
      const items = Array.isArray(v) ? v : []
      if (!items.length) fail(`cần ít nhất một ${what}.`)
      return items.length > max ? fail(`tối đa ${max} ${what}.`) : items
    }

    switch (raw?.type) {
      case 'section': {
        const key = clip(raw.key, 200)
        return key ? { ...base, type: 'section' as const, key } : fail('thiếu mã phần.')
      }
      case 'slider':
        return {
          ...base,
          type: 'slider' as const,
          seconds: Math.min(30, Math.max(0, Math.round(Number(raw.seconds) || 0))),
          slides: list(raw.slides, MAX_SLIDES, 'slide').map((s) => ({
            image: image(s?.image, true, 'ảnh cho mỗi slide'),
            mobileImage: image(s?.mobileImage, false, 'ảnh điện thoại'),
            eyebrow: clip(s?.eyebrow, 80),
            title: clip(s?.title, 140),
            text: clip(s?.text, 300),
            buttonText: clip(s?.buttonText, 40),
            link: link(s?.link),
          })),
        }
      case 'banners':
        return {
          ...base,
          type: 'banners' as const,
          title: clip(raw.title, 140),
          columns: ([2, 3, 4].includes(Number(raw.columns)) ? Number(raw.columns) : 3) as 2 | 3 | 4,
          items: list(raw.items, MAX_BANNERS, 'banner').map((b) => ({
            image: image(b?.image, true, 'ảnh cho mỗi banner'),
            caption: clip(b?.caption, 80),
            title: clip(b?.title, 100),
            buttonText: clip(b?.buttonText, 40),
            link: link(b?.link),
          })),
        }
      case 'products': {
        const source: ProductSource = ['newest', 'sale', 'category', 'manual'].includes(raw.source) ? raw.source : 'newest'
        const categoryId = Number(raw.categoryId) || undefined
        const productIds = [
          ...new Set((Array.isArray(raw.productIds) ? raw.productIds : []).map(Number).filter((n: number) => Number.isInteger(n) && n > 0)),
        ].slice(0, MAX_PRODUCTS) as number[]
        if (source === 'category' && !categoryId) fail('chưa chọn danh mục.')
        if (source === 'manual' && !productIds.length) fail('chưa chọn sản phẩm nào.')
        const title = clip(raw.title, 140) || fail('chưa nhập tiêu đề.')
        return {
          ...base,
          type: 'products' as const,
          title,
          source,
          categoryId,
          productIds,
          limit: Math.min(MAX_PRODUCTS, Math.max(2, Math.round(Number(raw.limit) || 8))),
          buttonText: clip(raw.buttonText, 40),
        }
      }
      case 'about':
        return {
          ...base,
          type: 'about' as const,
          title: clip(raw.title, 140) || fail('chưa nhập tiêu đề.'),
          text: clip(raw.text, 2000),
          image: image(raw.image, true),
          ...(raw.imageRight ? { imageRight: true } : {}),
          buttonText: clip(raw.buttonText, 40),
          link: link(raw.link),
        }
      default:
        return fail('loại khối không được hỗ trợ.')
    }
  })
  return blocks as HomeBlock[]
}

// ---------- Tách trang chủ hiện có thành từng phần ----------

const TOKEN =
  /<!--[\s\S]*?-->|<(script|style)\b(?:"[^"]*"|'[^']*'|[^'">])*>[\s\S]*?<\/\1\s*>|<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])

const LABELS: [RegExp, string][] = [
  [/\bhome-hero\b/, 'Banner đầu trang'],
  [/\bhome-process-wrap\b/, 'Quy trình triển khai'],
  [/\bhome-solutions\b/, 'Giải pháp'],
  [/\bhome-news-section\b/, 'Tin tức'],
  [/\bcta-band\b/, 'Dải kêu gọi tư vấn'],
]

function describe(html: string) {
  const classes = html.match(/^<[\w-]+\b[^>]*?\sclass="([^"]*)"/)?.[1] || ''
  const known = LABELS.find(([pattern]) => pattern.test(classes))?.[1]
  const heading = html
    .match(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/)?.[1]
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
  const short = heading && heading.length > 60 ? heading.slice(0, 60) + '…' : heading
  return { classes, label: [known, short].filter(Boolean).join(': ') || classes || 'Phần nội dung' }
}

export type Section = { key: string; label: string; html: string; outside?: boolean }

/** Cắt một đoạn HTML thành các thẻ cấp một. Chữ nằm giữa hai thẻ được gộp vào thẻ đứng trước. */
function topLevel(html: string): { lead: string; parts: string[] } {
  const cuts: number[] = []
  let depth = 0
  TOKEN.lastIndex = 0
  for (let m; (m = TOKEN.exec(html));) {
    const [, , closing, tag, attrs] = m
    if (!tag) continue
    if (closing) {
      if (depth > 0) depth--
    } else if (VOID.has(tag.toLowerCase()) || attrs.endsWith('/')) {
      continue
    } else if (depth++ === 0) cuts.push(m.index)
  }
  if (!cuts.length) return { lead: html, parts: [] }
  return { lead: html.slice(0, cuts[0]), parts: cuts.map((at, i) => html.slice(at, cuts[i + 1] ?? html.length)) }
}

/**
 * Chia trang chủ thành các phần: phần đứng trước <main> (banner đầu trang) và các phần trong <main>.
 * Ghép `before` + phần ngoài + `mainOpen` + phần trong + `after` cho đúng bằng nội dung gốc.
 */
export function splitSections(body: string): { before: string; mainOpen: string; sections: Section[]; after: string } {
  const open = body.match(/<main\b[^>]*>/)
  const end = body.lastIndexOf('</main>')
  const hasMain = Boolean(open && end > open.index!)
  const outer = topLevel(hasMain ? body.slice(0, open!.index) : '')
  const inner = topLevel(hasMain ? body.slice(open!.index! + open![0].length, end) : body)
  // Không có phần nào ngoài <main> thì phần chữ đứng đầu nằm trong `before`.
  const before = outer.parts.length ? outer.lead : ''
  const mainOpen = hasMain ? (outer.parts.length ? '' : outer.lead) + open![0] + inner.lead : inner.lead

  const count = new Map<string, number>()
  const section = (html: string, outside: boolean): Section => {
    const { classes, label } = describe(html)
    const stem = classes.trim().split(/\s+/).slice(0, 3).join(' ') || html.match(/^<([\w-]+)/)?.[1] || 'khoi'
    const n = count.get(stem) || 0
    count.set(stem, n + 1)
    return { key: `${stem}#${n}`, label, html, ...(outside ? { outside } : {}) }
  }
  const sections = [...outer.parts.map((p) => section(p, true)), ...inner.parts.map((p) => section(p, false))]
  return { before, mainOpen, sections, after: hasMain ? body.slice(end) : '' }
}

/** Bố cục hiển thị: theo bản đã lưu; phần có sẵn chưa được nhắc tới (mới thêm bằng HTML) nằm cuối. */
export function mergeLayout(saved: HomeBlock[] | null, sections: Section[]): HomeBlock[] {
  const keys = new Set(sections.map((s) => s.key))
  const kept = (saved || []).filter((b) => b.type !== 'section' || keys.has(b.key))
  const used = new Set(kept.map((b) => (b.type === 'section' ? b.key : '')))
  const missing = sections
    .filter((s) => !used.has(s.key))
    .map((s, i): HomeBlock => ({ id: `s${i}-${s.key.replace(/[^\w-]/g, '-').slice(0, 30)}`, type: 'section', key: s.key }))
  return [...kept, ...missing]
}
