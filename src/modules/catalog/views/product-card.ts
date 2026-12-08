import { esc } from '@/shared/html/escape'
import { formatMoney } from '@/shared/format'
import { isOnSale } from '@/modules/catalog/catalog.repository'

export const mediaUrl = (media: any) => (media && typeof media === 'object' && media.url ? media.url : '/assets/enova-logo.png')

const productPath = (p: any) => {
  const custom = String(p.link || '').trim()
  return /^(\/(?!\/)|https?:\/\/)/.test(custom) ? custom : p.slug ? `/sp/${p.slug}` : '/san-pham'
}

export const discountPercent = (p: any) => (isOnSale(p) ? Math.round((1 - p.priceValue / p.comparePrice) * 100) : 0)

export function productCard(p: any) {
  const link = esc(productPath(p))
  const name = esc(p.name)
  const off = discountPercent(p)
  const price = p.price
    ? `<strong>${esc(p.price)}</strong>${p.priceUnit ? `<span>${esc(p.priceUnit)}</span>` : ''}${off ? `<s>${formatMoney(p.comparePrice)}</s>` : ''}`
    : '<em>Liên hệ báo giá</em>'
  return `<article class="ct-card product-tile" data-product-name="${esc(String(p.name).toLocaleLowerCase('vi'))}" data-product-type="${esc(p.productType)}"><a class="ct-card-img" href="${link}">${off ? `<span class="ct-off">-${off}%</span>` : ''}${p.stockLabel ? `<span class="ct-badge">${esc(p.stockLabel)}</span>` : ''}<img src="${esc(mediaUrl(p.image))}" alt="${name}" class="card-photo" width="600" height="600" loading="lazy" decoding="async"></a><div class="ct-card-body"><span class="ct-brand">${esc(p.brand || p.productType || 'ENOVA')}</span><h3><a href="${link}">${name}</a></h3><div class="ct-price">${price}</div></div></article>`
}

export const productGrid = (products: any[]) => `<div class="ct-grid">${products.map(productCard).join('')}</div>`
