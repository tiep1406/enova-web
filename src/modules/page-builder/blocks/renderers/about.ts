import { esc } from '@/shared/html/escape'
import type { AboutBlock } from '@/modules/page-builder/blocks/model'
import { button } from './button'

export function renderAbout(block: AboutBlock) {
  const paragraphs = block.text
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`)
    .join('')
  return `<section class="hb-section container"><div class="hb-about${block.imageRight ? ' hb-about-reverse' : ''}"><img src="${esc(block.image)}" alt="${esc(block.title)}" loading="lazy" decoding="async" width="800" height="600"><div><h2>${esc(block.title)}</h2>${paragraphs}${button(block.buttonText, block.link)}</div></div></section>`
}
