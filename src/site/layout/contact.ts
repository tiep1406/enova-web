/**
 * Thông tin liên hệ: nội dung được viết với giá trị mặc định, khi hiển thị được thay bằng giá trị
 * trong "Thông tin chung" của trang quản trị.
 */
import { DEFAULTS, type SiteSettings } from '@/modules/appearance/contact-defaults'
import { esc, safeUrl } from '@/shared/html/escape'

const icon = (path: string) =>
  `<span aria-hidden="true" class="icon"><svg class="svg-ico" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg></span>`
const PIN = icon('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path><circle cx="12" cy="10" r="3"></circle>')
const CLOCK = icon('<circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>')

/** Các cặp [giá trị mặc định, giá trị đang dùng] cần thay trong HTML. */
export function contactSwaps(s: SiteSettings): [string, string][] {
  const swaps: [string, string][] = [
    [DEFAULTS.phoneIntl, esc(s.phoneIntl)],
    [DEFAULTS.phoneDisplay, esc(s.phoneDisplay)],
    [`tel:${DEFAULTS.zaloPhone}`, `tel:${esc(s.phoneIntl)}`],
    [`zalo.me/${DEFAULTS.zaloPhone}`, `zalo.me/${esc(s.zaloPhone)}`],
    [DEFAULTS.email, esc(s.email)],
  ]
  return swaps.filter(([from, to]) => to && from !== to)
}

export function applyContact(html: string, s: SiteSettings) {
  // Địa chỉ và giờ làm việc để trống thì ẩn cả dòng.
  const address = s.addressShort || s.addressLong
  const link = (href: string, label: string) =>
    `<div class="f-info-row"><span class="f-info-text"><a href="${safeUrl(href)}" target="_blank" rel="noopener noreferrer">${label}</a></span></div>`
  const blocks: Record<string, string> = {
    TOPBAR_ADDRESS: address ? `<span class="topbar-item">${PIN} ${esc(address)}</span><span class="topbar-sep">|</span>` : '',
    TOPBAR_HOURS: s.hours ? `<span class="topbar-sep">|</span><span class="topbar-time">${CLOCK} ${esc(s.hours)}</span>` : '',
    DRAWER_EXTRA: [
      s.addressLong && `<p class="drawer-contact-line">${PIN} <span>${esc(s.addressLong)}</span></p>`,
      s.hours && `<p class="drawer-contact-line">${CLOCK} <span>${esc(s.hours)}</span></p>`,
    ]
      .filter(Boolean)
      .join(''),
    FOOTER_ADDRESS: [
      s.addressLong &&
        `<div class="f-info-row"><span class="f-info-icon">${PIN}</span><span class="f-info-text">${esc(s.addressLong)}</span></div>`,
      s.facebook && link(s.facebook, 'Nhắn tin qua Facebook'),
      s.youtube && link(s.youtube, 'YouTube'),
    ]
      .filter(Boolean)
      .join(''),
  }
  html = html.replace(/\{\{(TOPBAR_ADDRESS|TOPBAR_HOURS|DRAWER_EXTRA|FOOTER_ADDRESS)\}\}/g, (_, key) => blocks[key])
  for (const [from, to] of contactSwaps(s)) html = html.split(from).join(to)
  return html
}
