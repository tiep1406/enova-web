/** Thẻ dự án và thẻ tin tức. */
import { mediaUrl } from '@/modules/catalog/views/product-card'
import { formatDate } from '@/shared/format'
import { esc, safeUrl } from '@/shared/html/escape'

export function projectCard(p: any) {
  const link = safeUrl(p.link, '/du-an')
  return `<article class="feature-card project-tile" data-project-type="${esc(p.type)}"><a href="${link}" class="card-photo-link"><img src="${esc(mediaUrl(p.image))}" alt="${esc(p.imageAlt || p.title)}" class="card-photo" width="900" height="600" decoding="async" loading="lazy"></a><div class="feature-card-body"><span class="micro-label">${esc(p.label)}</span><h3><a href="${link}" class="">${esc(p.title)}</a></h3><p>${esc(p.summary)}</p><a href="${link}" class="text-link">${esc(p.linkText || 'Xem giải pháp →')}</a></div></article>`
}

export function newsCard(p: any, variant: 'list' | 'home') {
  const link = `/kien-thuc/${esc(p.slug)}`
  const title = esc(p.cardTitle || p.title)
  const label = variant === 'list' ? `<span class="micro-label">${esc(p.category)}</span>` : ''
  const style = variant === 'list' ? ' style="display:block;margin:6px 0;"' : ''
  return `<article class="feature-card news-card"><a href="${link}" class="card-photo-link"><img src="${esc(mediaUrl(p.cardImage || p.cover))}" alt="${title}" class="card-photo" width="900" height="600" decoding="async" loading="lazy"></a><div class="feature-card-body">${label}<small class="news-date"${style}>${formatDate(p.publishedAt)}</small><h3><a href="${link}" class="">${title}</a></h3><p>${esc(p.excerpt || p.lead)}</p><a href="${link}" class="text-link">${variant === 'list' ? 'Đọc chi tiết →' : 'Đọc thêm →'}</a></div></article>`
}
