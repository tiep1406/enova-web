import { esc } from '@/shared/html/escape'
import { findBlockProducts } from '@/modules/catalog/catalog.repository'
import { productGrid } from '@/modules/catalog/views/product-card'
import type { ProductsBlock } from '@/modules/page-builder/blocks/model'

export async function renderProducts(block: ProductsBlock) {
  const { docs, link } = await findBlockProducts(block)
  if (!docs.length) return ''
  const more = block.buttonText
    ? `<p class="hb-more"><a class="btn ct-btn-line" href="${esc(link)}">${esc(block.buttonText)} →</a></p>`
    : ''
  return `<section class="hb-section container"><h2 class="hb-heading">${esc(block.title)}</h2>${productGrid(docs)}${more}</section>`
}
