/** Tệp cho công cụ tìm kiếm và trình đọc tin: sitemap, RSS, robots.txt. */
import { listCategories, listProductPaths } from '@/modules/catalog/catalog.repository'
import { listPageSummaries, listPublishedPosts } from '@/modules/content/content.repository'
import { AI_PAGE, SHOW_AI_ASSISTANT } from '@/shared/features'
import { esc } from '@/shared/html/escape'
import { SITE_URL } from './config'

const text = (body: string, type: string) =>
  new Response(body, { headers: { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'public, max-age=300' } })

export async function sitemap() {
  const items = [
    ...(await listPageSummaries()).filter((p) => SHOW_AI_ASSISTANT || p.path !== AI_PAGE).map((p) => ({ path: p.path, mod: p.updatedAt })),
    ...(await listPublishedPosts()).map((p) => ({ path: `/kien-thuc/${p.slug}`, mod: p.updatedAt || p.publishedAt })),
    ...['/san-pham', '/khuyen-mai'].map((path) => ({ path, mod: undefined })),
    ...(await listCategories()).map((c) => ({ path: `/danh-muc/${c.slug}`, mod: c.updatedAt })),
    ...(await listProductPaths()).filter((p) => p.slug).map((p) => ({ path: `/sp/${p.slug}`, mod: p.updatedAt })),
  ]
  const urls = items
    .map((i) => `<url><loc>${esc(SITE_URL + i.path)}</loc>${i.mod ? `<lastmod>${String(i.mod).slice(0, 10)}</lastmod>` : ''}</url>`)
    .join('')
  return text(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    'application/xml',
  )
}

export async function rss() {
  const items = (await listPublishedPosts())
    .slice(0, 30)
    .map((p) => {
      const link = esc(`${SITE_URL}/kien-thuc/${p.slug}`)
      return `<item><title>${esc(p.title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate><description>${esc(p.excerpt || p.lead)}</description></item>`
    })
    .join('')
  return text(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>ENOVA</title><link>${esc(SITE_URL)}</link><description>Tin tức và dự án ENOVA</description>${items}</channel></rss>`,
    'application/rss+xml',
  )
}

export const robots = () =>
  text(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /cms\n\nSitemap: ${SITE_URL}/sitemap.xml\n`, 'text/plain')
