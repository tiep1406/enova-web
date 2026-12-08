// Menu chính của website: dữ liệu mặc định, kiểm tra dữ liệu nhập và dựng HTML.
// File này không phụ thuộc server để trang quản trị (trình duyệt) cũng dùng được.
import { esc, externalAttrs as external } from '@/shared/html/escape'

export type MenuLink = { label: string; href: string; hidden?: boolean }
export type MenuItem = MenuLink & { mobileOnly?: boolean; children?: MenuLink[] }

export const MAX_ITEMS = 12
export const MAX_CHILDREN = 30
export const HREF = /^(\/(?!\/)[^\s"'<>\\]*|https?:\/\/[^\s"'<>\\]+|tel:[+0-9]+|mailto:[^\s"'<>\\]+|#[\w-]*)$/i

const link = (label: string, href: string): MenuLink => ({ label, href })

export const DEFAULT_MENU: MenuItem[] = [
  link('Trang chủ', '/'),
  {
    ...link('Giải pháp', '/giai-phap'),
    children: [
      link('Điện mặt trời cho gia đình', '/giai-phap/dien-mat-troi-gia-dinh'),
      link('Điện mặt trời cho doanh nghiệp', '/giai-phap/dien-mat-troi-doanh-nghiep'),
      link('Điện mặt trời nhà hàng & khách sạn', '/giai-phap/dien-mat-troi-nha-hang-khach-san'),
      link('Điện mặt trời nhà xưởng', '/giai-phap/dien-mat-troi-nha-xuong'),
      link('Điện mặt trời trạm sạc', '/giai-phap/tram-sac-xe-dien'),
    ],
  },
  link('Dự án', '/du-an'),
  {
    ...link('Sản phẩm', '/san-pham'),
    children: [
      link('Tất cả sản phẩm', '/san-pham'),
      link('Inverter', '/danh-muc/inverter'),
      link('Pin lưu trữ', '/danh-muc/pin-luu-tru-lithium'),
      link('Tấm pin', '/danh-muc/pin-nang-luong-mat-troi'),
      link('Đèn Solar', '/danh-muc/den-nang-luong-mat-troi'),
      link('Đèn LED', '/danh-muc/he-thong-chieu-sang'),
      link('Dụng cụ cầm tay', '/danh-muc/dung-cu-cam-tay-nhap-khau'),
      link('Thiết bị đo Fluke', '/danh-muc/fluke'),
      link('Vật tư MRO', '/danh-muc/vat-tu-tieu-hao'),
      link('Khuyến mãi', '/khuyen-mai'),
    ],
  },
  {
    ...link('Kiến thức', '/kien-thuc'),
    children: [
      link('Tin tức ngành', '/kien-thuc'),
      link('Hỏi đáp thường gặp', '/cau-hoi-thuong-gap'),
      link('Công cụ tính tiết kiệm', '/cong-cu/tinh-tiet-kiem-dien'),
    ],
  },
  {
    ...link('Về chúng tôi', '/gioi-thieu'),
    children: [link('Về ENOVA', '/gioi-thieu'), link('Quy trình 5 bước', '/gioi-thieu/quy-trinh')],
  },
  { ...link('Liên hệ trực tiếp', '/lien-he'), mobileOnly: true },
]

/** Kiểm tra và làm sạch menu trước khi lưu. Ném lỗi bằng tiếng Việt nếu dữ liệu không hợp lệ. */
export function normalizeMenu(input: unknown): MenuItem[] {
  if (!Array.isArray(input) || !input.length) throw new Error('Menu cần có ít nhất một mục.')
  if (input.length > MAX_ITEMS) throw new Error(`Menu chính tối đa ${MAX_ITEMS} mục.`)
  const clean = (raw: any, where: string): MenuLink => {
    const label = String(raw?.label ?? '').trim()
    const href = String(raw?.href ?? '').trim()
    if (!label) throw new Error(`${where}: chưa nhập tên.`)
    if (label.length > 60) throw new Error(`${where}: tên dài quá 60 ký tự.`)
    if (!href) throw new Error(`${where} “${label}”: chưa nhập đường dẫn.`)
    if (href.length > 300 || !HREF.test(href))
      throw new Error(`${where} “${label}”: đường dẫn không hợp lệ. Ví dụ đúng: /lien-he hoặc https://…`)
    return { label, href, ...(raw.hidden ? { hidden: true } : {}) }
  }
  return input.map((raw: any, i) => {
    const item: MenuItem = clean(raw, `Mục ${i + 1}`)
    if (raw.mobileOnly) item.mobileOnly = true
    const children = Array.isArray(raw.children) ? raw.children : []
    if (children.length > MAX_CHILDREN) throw new Error(`“${item.label}”: tối đa ${MAX_CHILDREN} mục con.`)
    if (children.length) item.children = children.map((c: any, j: number) => clean(c, `“${item.label}”, mục con ${j + 1}`))
    return item
  })
}

/** Slug danh mục mà một đường dẫn trỏ tới, hoặc null. */
export const categorySlug = (href: string) => href.match(/^\/danh-muc\/([^/?#]+)\/?(?:[?#].*)?$/)?.[1] ?? null

/** Bỏ mục đã ẩn và mục trỏ tới danh mục không còn hiển thị (tránh khách bấm vào trang lỗi). */
export function visibleMenu(items: MenuItem[], categories: Set<string>): MenuItem[] {
  const ok = (l: MenuLink) => {
    const slug = categorySlug(l.href)
    return !l.hidden && (!slug || categories.has(slug))
  }
  return items.filter(ok).map((item) => ({ ...item, children: (item.children || []).filter(ok) }))
}

// ---------- Dựng HTML ----------
const anchor = (href: string, cls: string, inner: string) => `<a href="${esc(href)}" class="${cls}"${external(href)}>${inner}</a>`
const sectionOf = (href: string) => (href === '/' ? '/' : href.startsWith('/') ? '/' + href.split(/[/?#]/)[1] : '')

export function desktopMenu(items: MenuItem[], pagePath: string) {
  const section = sectionOf(pagePath)
  let marked = false
  return items
    .filter((i) => !i.mobileOnly)
    .map((item) => {
      const current = !marked && sectionOf(item.href) === section
      marked ||= current
      const children = item.children || []
      const title = esc(item.label) + (children.length ? ' <span class="nav-chevron">▾</span>' : '')
      const dropdown = children.length
        ? `<div class="dropdown">${children.map((c) => anchor(c.href, '', esc(c.label))).join('')}</div>`
        : ''
      return `<div class="nav-item ${current ? 'current' : ''}">${anchor(item.href, 'nav-link', title)}${dropdown}</div>`
    })
    .join('')
}

const svg = (name: string, size: number, shapes: string) =>
  `<span aria-hidden="true" class="icon icon-${name}"><svg class="svg-ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg></span>`

// Biểu tượng trên menu điện thoại được chọn theo đường dẫn của mục.
const ICONS: Record<string, string> = {
  '/': svg(
    'home',
    16,
    '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline>',
  ),
  '/giai-phap': svg('bolt', 30, '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>'),
  '/du-an': svg(
    'building',
    16,
    '<rect x="4" y="2" width="16" height="20" rx="2"></rect><line x1="9" y1="6" x2="9" y2="6.01"></line><line x1="15" y1="6" x2="15" y2="6.01"></line><line x1="9" y1="10" x2="9" y2="10.01"></line><line x1="15" y1="10" x2="15" y2="10.01"></line><line x1="9" y1="14" x2="9" y2="14.01"></line><line x1="15" y1="14" x2="15" y2="14.01"></line><line x1="9" y1="18" x2="15" y2="18"></line>',
  ),
  '/san-pham': svg(
    'battery',
    16,
    '<rect x="1" y="6" width="18" height="12" rx="2"></rect><line x1="23" y1="10" x2="23" y2="14"></line><line x1="6" y1="10" x2="6" y2="14"></line><line x1="10" y1="10" x2="10" y2="14"></line>',
  ),
  '/kien-thuc': svg(
    'doc',
    30,
    '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line>',
  ),
  '/gioi-thieu': svg('shield', 16, '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>'),
  '/lien-he': svg(
    'phone',
    15,
    '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>',
  ),
}
const DEFAULT_ICON = svg('dot', 16, '<polyline points="9 6 15 12 9 18"></polyline>')

export function mobileMenu(items: MenuItem[]) {
  return items
    .map((item, i) => {
      const children = item.children || []
      const id = `drawer-sub-${i}`
      const main = anchor(
        item.href,
        'drawer-nav-link',
        `<span class="nav-icon">${ICONS[item.href] || DEFAULT_ICON}</span> <span class="nav-text">${esc(item.label)}</span>`,
      )
      const toggle = children.length
        ? `<button type="button" class="drawer-sub-toggle" aria-label="Mở danh mục con ${esc(item.label)}" aria-expanded="false" data-sub-toggle="${id}"><span class="chevron-ico">▾</span></button>`
        : ''
      const sub = children.length
        ? `<div class="drawer-sub" id="${id}" hidden>${children.map((c) => anchor(c.href, 'drawer-sub-link', esc(c.label))).join('')}</div>`
        : ''
      return `<div class="drawer-nav-group ${children.length ? 'has-sub' : ''}"><div class="drawer-nav-row">${main}${toggle}</div>${sub}</div>`
    })
    .join('')
}
