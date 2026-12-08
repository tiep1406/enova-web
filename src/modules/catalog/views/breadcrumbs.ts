import { esc } from '@/shared/html/escape'

/** Đường dẫn phân cấp. Mục không có liên kết là trang hiện tại. */
export const breadcrumbs = (items: [label: string, href?: string][]) =>
  `<nav class="ct-crumbs" aria-label="Đường dẫn"><a href="/">Trang chủ</a>${items.map(([label, href]) => ` <span>›</span> ${href ? `<a href="${esc(href)}">${esc(label)}</a>` : `<b>${esc(label)}</b>`}`).join('')}</nav>`
