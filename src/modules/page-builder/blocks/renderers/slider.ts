import { esc, externalAttrs } from '@/shared/html/escape'
import type { Slide, SliderBlock } from '@/modules/page-builder/blocks/model'
import { button } from './button'

export const SLIDER_SCRIPT = '<script src="/assets/js/home.js?v=1" defer></script>'

function slide(s: Slide, index: number, total: number, heading: 'h1' | 'h2') {
  const content = [
    s.eyebrow && `<span class="hb-eyebrow">${esc(s.eyebrow)}</span>`,
    s.title && `<${heading} class="hb-title">${esc(s.title)}</${heading}>`,
    s.text && `<p>${esc(s.text)}</p>`,
    button(s.buttonText, s.link),
  ]
    .filter(Boolean)
    .join('')
  const picture = `<picture>${s.mobileImage ? `<source media="(max-width: 700px)" srcset="${esc(s.mobileImage)}">` : ''}<img src="${esc(s.image)}" alt="${esc(s.title || '')}" ${index === 0 ? 'fetchpriority="high" loading="eager"' : 'loading="lazy"'} decoding="async" width="1600" height="640"></picture>`
  // Slide không có nút thì cả ảnh là liên kết.
  const media =
    s.link && !s.buttonText
      ? `<a class="hb-slide-link" href="${esc(s.link)}"${externalAttrs(s.link)} aria-label="${esc(s.title || 'Xem thêm')}">${picture}</a>`
      : picture
  return `<div class="hb-slide${content ? ' hb-has-text' : ''}" role="group" aria-label="${index + 1} / ${total}">${media}${content ? `<div class="hb-slide-text"><div class="container">${content}</div></div>` : ''}</div>`
}

export function renderSlider(block: SliderBlock, mainHeading: boolean) {
  const total = block.slides.length
  const slides = block.slides.map((s, i) => slide(s, i, total, mainHeading && i === 0 ? 'h1' : 'h2')).join('')
  const controls =
    total > 1
      ? `<button type="button" class="hb-arrow hb-prev" data-hb-step="-1" aria-label="Ảnh trước">‹</button><button type="button" class="hb-arrow hb-next" data-hb-step="1" aria-label="Ảnh sau">›</button><div class="hb-dots">${block.slides.map((_, i) => `<button type="button" data-hb-dot="${i}" aria-label="Ảnh ${i + 1}"${i === 0 ? ' aria-current="true"' : ''}></button>`).join('')}</div>`
      : ''
  return `<section class="hb-slider" data-hb-slider data-seconds="${block.seconds}" aria-roledescription="carousel"><div class="hb-track">${slides}</div>${controls}</section>`
}
