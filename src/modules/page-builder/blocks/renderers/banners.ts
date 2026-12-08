import { esc, externalAttrs } from '@/shared/html/escape'
import type { Banner, BannersBlock } from '@/modules/page-builder/blocks/model'

function banner(b: Banner) {
  const text = [
    b.caption && `<small>${esc(b.caption)}</small>`,
    b.title && `<strong>${esc(b.title)}</strong>`,
    b.buttonText && `<span class="hb-banner-btn">${esc(b.buttonText)}</span>`,
  ]
    .filter(Boolean)
    .join('')
  const inner = `<img src="${esc(b.image)}" alt="${esc(b.title || b.caption || '')}" loading="lazy" decoding="async" width="800" height="600">${text ? `<span class="hb-banner-text">${text}</span>` : ''}`
  return b.link
    ? `<a class="hb-banner" href="${esc(b.link)}"${externalAttrs(b.link)}>${inner}</a>`
    : `<div class="hb-banner">${inner}</div>`
}

export const renderBanners = (block: BannersBlock) =>
  `<section class="hb-section container">${block.title ? `<h2 class="hb-heading">${esc(block.title)}</h2>` : ''}<div class="hb-banners hb-cols-${block.columns}">${block.items.map(banner).join('')}</div></section>`
