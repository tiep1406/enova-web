/** Trang chi tiết sản phẩm. */
import { esc, jsonLdScript } from '@/shared/html/escape'
import { cleanDescription } from '@/shared/html/sanitize'
import { formatMoney } from '@/shared/format'
import { findProductBySlug, findRelatedProducts } from '@/modules/catalog/catalog.repository'
import { breadcrumbs } from './breadcrumbs'
import type { CatalogView } from './list-page'
import { discountPercent, mediaUrl, productGrid } from './product-card'

export type ProductView = CatalogView & { image: string; jsonLd: string }

function gallery(product: any) {
  const images = [product.image, ...(product.gallery || [])].filter((m) => m && typeof m === 'object')
  const unique = [...new Map(images.map((m: any) => [m.id, m])).values()] as any[]
  const main = mediaUrl(unique[0])
  const thumbs =
    unique.length > 1
      ? `<div class="ct-thumbs">${unique.map((m, i) => `<button type="button" data-ct-thumb="${esc(m.url)}"${i === 0 ? ' aria-current="true"' : ''} aria-label="Ảnh ${i + 1}"><img src="${esc(m.sizes?.thumb?.url || m.url)}" alt="" width="80" height="80" loading="lazy"></button>`).join('')}</div>`
      : ''
  return {
    main,
    html: `<div class="ct-gallery"><div class="ct-main"><img id="product-main-view-img" src="${esc(main)}" alt="${esc(product.name)}" width="800" height="800"></div>${thumbs}</div>`,
  }
}

function priceBlock(p: any) {
  const off = discountPercent(p)
  return p.price
    ? `<strong>${esc(p.price)}</strong>${off ? `<s>${formatMoney(p.comparePrice)}</s><span class="ct-off-inline">-${off}%</span>` : ''}`
    : '<strong class="ct-ask">Liên hệ báo giá</strong>'
}

const variantTable = (variants: any[] | undefined) =>
  variants?.length
    ? `<table class="ct-variants"><thead><tr><th>Phiên bản</th><th>Giá</th></tr></thead><tbody>${variants.map((v) => `<tr><td>${esc(v.label)}</td><td>${esc(v.price || 'Liên hệ')}</td></tr>`).join('')}</tbody></table>`
    : ''

const CALL_ACTIONS =
  '<div class="ct-actions"><a class="btn btn-gold" href="#yeu-cau-bao-gia">Yêu cầu báo giá</a><a class="btn ct-btn-line" href="tel:+84975766069">Gọi 0975 766 069</a><a class="btn ct-btn-line" href="https://zalo.me/0975766069" target="_blank" rel="noopener noreferrer">Chat Zalo</a></div><p class="ct-note">Giá tham khảo, có thể thay đổi. Vui lòng liên hệ để xác nhận giá và tình trạng hàng.</p>'

const quoteForm = (productName: string) =>
  `<div class="ct-quote" id="yeu-cau-bao-gia"><h2>Yêu cầu báo giá</h2><form class="lead-form" data-lead-form><input type="hidden" name="source" value="san-pham"><input type="hidden" name="type" value="Hỏi mua sản phẩm"><div class="honey" aria-hidden="true"><label>Không điền ô này <input tabindex="-1" autocomplete="off" name="website"></label></div><div class="field-grid"><label>Họ và tên *<input required name="name" minlength="2" maxlength="90" autocomplete="name"></label><label>Số điện thoại *<input required name="phone" type="tel" pattern="[0-9+\\(\\). \\-]{9,20}" autocomplete="tel"></label></div><label>Nội dung<textarea name="message" rows="3" maxlength="1500">Tôi cần báo giá: ${esc(productName)}</textarea></label><label class="consent-line"><input name="consent" type="checkbox" required> Tôi đồng ý để ENOVA liên hệ theo <a href="/chinh-sach/bao-mat">chính sách bảo mật</a>.</label><button type="submit" class="btn btn-gold">Gửi yêu cầu →</button><p class="form-status" role="status" aria-live="polite"></p></form></div>`

export async function renderProductPage(slug: string): Promise<ProductView | null> {
  const p = await findProductBySlug(slug)
  if (!p) return null

  const images = gallery(p)
  const visibleCategories = (p.categories || []).filter((c: any) => typeof c === 'object' && c.visible !== false)
  const firstCategory = visibleCategories[0]
  const kindName = p.productType || firstCategory?.title
  const meta = [
    ['Thương hiệu', p.brand],
    ['Loại', kindName],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `<li><span>${k}</span><b>${esc(v)}</b></li>`)
    .join('')
  const specs = p.specs?.length ? `<ul class="ct-specs">${p.specs.map((s: any) => `<li>${esc(s.text)}</li>`).join('')}</ul>` : ''
  const related = await findRelatedProducts(
    p.id,
    (p.categories || []).map((c: any) => (typeof c === 'object' ? c.id : c)),
  )

  const trail: [string, string?][] = [
    ['Sản phẩm', '/san-pham'],
    ...(firstCategory ? ([[firstCategory.title, `/danh-muc/${firstCategory.slug}`]] as [string, string][]) : []),
    [p.name],
  ]
  const info = `<div class="ct-info"><h1>${esc(p.name)}</h1><ul class="ct-meta">${meta}</ul><div class="ct-price ct-price-lg">${priceBlock(p)}</div>${variantTable(p.variants)}${specs}${CALL_ACTIONS}</div>`
  const description = p.description
    ? `<div class="ct-desc"><h2>Mô tả sản phẩm</h2><div class="ct-prose">${cleanDescription(p.description)}</div></div>`
    : ''
  const relatedBlock = related.length ? `<div class="ct-related"><h2>Sản phẩm liên quan</h2>${productGrid(related)}</div>` : ''
  const body = `<main id="main"><section class="container ct-page">${breadcrumbs(trail)}<div class="ct-detail">${images.html}${info}</div>${description}${quoteForm(p.name)}${relatedBlock}</section></main><script src="/assets/js/catalog.js?v=1" defer></script>`

  const jsonLd = jsonLdScript({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    brand: p.brand ? { '@type': 'Brand', name: p.brand } : undefined,
    image: images.main,
    offers: p.priceValue > 0 ? { '@type': 'Offer', price: p.priceValue, priceCurrency: 'VND' } : undefined,
  })
  const summary = [p.brand, kindName, p.price].filter(Boolean).join(' • ')
  return { title: `${p.name} | ENOVA`, description: `${p.name}. ${summary}`.slice(0, 300), body, image: images.main, jsonLd }
}
