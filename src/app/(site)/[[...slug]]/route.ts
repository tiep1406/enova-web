/** Điểm vào của website công khai: chuyển hướng, tệp SEO, còn lại giao cho bộ định tuyến. */
import { AI_PAGE, SHOW_AI_ASSISTANT } from '@/shared/features'
import { robots, rss, sitemap } from '@/site/feeds'
import { redirectOldPath } from '@/site/old-urls.mjs'
import { renderPath } from '@/site/router'

export const dynamic = 'force-dynamic'

/** Trang đã gỡ hoặc đổi chỗ. */
const MOVED: Record<string, string> = {
  '/san-pham/tam-pin': '/danh-muc/pin-nang-luong-mat-troi',
  '/san-pham/inverter': '/danh-muc/inverter',
  '/san-pham/pin-luu-tru': '/danh-muc/pin-luu-tru-lithium',
  '/san-pham/tu-dien-vat-tu': '/danh-muc/vat-tu-tieu-hao',
}

const FILES: Record<string, () => Response | Promise<Response>> = { '/robots.txt': robots, '/sitemap.xml': sitemap, '/feed.xml': rss }

const redirect = (location: string, status: 301 | 302) => new Response(null, { status, headers: { location } })

export async function GET(req: Request, ctx: { params: Promise<{ slug?: string[] }> }) {
  const { slug = [] } = await ctx.params
  const path = '/' + slug.join('/')
  const query = Object.fromEntries(new URL(req.url).searchParams)

  // Trang trợ lý AI đang tạm ẩn: chuyển tạm (302) để sau này bật lại không bị trình duyệt nhớ.
  if (!SHOW_AI_ASSISTANT && path === AI_PAGE) return redirect('/lien-he', 302)
  const moved = MOVED[path] || redirectOldPath(path)
  // Location tương đối: không phụ thuộc tên miền hay proxy phía trước.
  if (moved && moved !== path) return redirect(encodeURI(moved), 301)
  if (FILES[path]) return FILES[path]()
  // Đường dẫn dạng file không tồn tại: trả 404 nhanh, không truy vấn dữ liệu.
  if (/\.[a-z0-9]+$/i.test(path)) return new Response('Not found', { status: 404 })

  const { status, html } = await renderPath(path, query)
  return new Response(html, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-cache',
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'SAMEORIGIN',
      'referrer-policy': 'strict-origin-when-cross-origin',
    },
  })
}
