// Gửi ảnh đúng kích thước màn hình (WebP) qua bộ tối ưu ảnh của Next.
// Áp dụng cho cả ảnh tĩnh và ảnh upload trong admin.
const WIDTHS = [384, 640, 828, 1080, 1920] // phải nằm trong deviceSizes/imageSizes của next.config
const OPTIMIZABLE = /^\/(assets|api\/media\/file)\/[^?#]+\.(png|jpe?g|webp)$/i

const optimized = (src: string, width: number) => `/_next/image?url=${encodeURIComponent(src)}&amp;w=${width}&amp;q=75`
const srcset = (src: string) => WIDTHS.map((w) => `${optimized(src, w)} ${w}w`).join(', ')

const sizesFor = (cls: string) => {
  if (/hero-slide-img/.test(cls)) return '100vw'
  if (/card-photo|prod-card-img/.test(cls)) return '(max-width: 768px) 100vw, 420px'
  return '(max-width: 768px) 100vw, 900px'
}

export function optimizeImages(html: string) {
  const body = html.replace(/<img\b[^>]*>/g, (tag) => {
    const src = tag.match(/\ssrc="([^"]+)"/)?.[1]
    // Bỏ qua ảnh đã có srcset và ảnh được JavaScript đổi src (gallery sản phẩm).
    if (!src || !OPTIMIZABLE.test(src) || /\ssrcset=|id="product-main-view-img"/.test(tag)) return tag
    const width = Number(tag.match(/\swidth="(\d+)"/)?.[1] || 0)
    if (width && width <= 100) return tag
    const sizes = sizesFor(tag.match(/\sclass="([^"]*)"/)?.[1] || '')
    return tag.replace(/\ssrc="[^"]+"/, () => ` src="${optimized(src, 1080)}" srcset="${srcset(src)}" sizes="${sizes}"`)
  })

  // Ảnh tải trước phải trùng đúng ảnh banner thực sự dùng, nếu không sẽ tải hai lần.
  const hero = html.match(/<img src="([^"]+)"[^>]*class="hero-slide-img"/)?.[1]
  const withoutPreload = body.replace(/<link rel="preload" as="image"[^>]*>/g, '')
  if (!hero || !OPTIMIZABLE.test(hero)) return withoutPreload
  return withoutPreload.replace(
    '</head>',
    () => `<link rel="preload" as="image" imagesrcset="${srcset(hero)}" imagesizes="100vw" fetchpriority="high"></head>`,
  )
}
