/**
 * Định tuyến website theo mẫu Chain of Responsibility: mỗi bộ xử lý nhận đường dẫn, trả về trang
 * nếu xử lý được, hoặc null để chuyển cho bộ kế tiếp. Bộ cuối cùng trả trang 404.
 */
import { getHomeLayout } from '@/modules/appearance/appearance.repository'
import { renderListPage, type ListKind, type Query } from '@/modules/catalog/views/list-page'
import { renderProductPage } from '@/modules/catalog/views/product-page'
import { findPageByPath, findPostBySlug } from '@/modules/content/content.repository'
import { composeHome } from '@/modules/page-builder/blocks/home-layout'
import { renderDocument } from './document'
import { genericHead, setMeta } from './layout/head'
import { fillContent } from './tokens'
import { renderPostPage } from './views/post-page'

export type RenderedPage = { status: number; html: string }
type Handler = (pagePath: string, query: Query) => Promise<RenderedPage | null>

const ok = (html: string): RenderedPage => ({ status: 200, html })

const matchCatalog = (pagePath: string): [ListKind, string] | null => {
  if (pagePath === '/san-pham') return ['all', '']
  if (pagePath === '/khuyen-mai') return ['sale', '']
  return /^\/danh-muc\/[a-z0-9-]+$/.test(pagePath) ? ['category', pagePath.slice(10)] : null
}

const catalogList: Handler = async (pagePath, query) => {
  const match = matchCatalog(pagePath)
  const view = match && (await renderListPage(match[0], match[1], query))
  if (!view) return null
  let head = genericHead(pagePath, view.title, view.description)
  if (view.noindex) head = head.replace('content="index, follow"', 'content="noindex, follow"')
  return ok(await renderDocument('/san-pham', head, view.body))
}

const productDetail: Handler = async (pagePath) => {
  const match = pagePath.match(/^\/sp\/([a-z0-9-]+)$/)
  const view = match && (await renderProductPage(match[1]))
  if (!view) return null
  const head = genericHead(pagePath, view.title, view.description, view.image)
  return ok(await renderDocument('/san-pham', head + view.jsonLd, view.body))
}

/** Trang nội dung tạo trong admin. */
const contentPage: Handler = async (pagePath) => {
  const page = await findPageByPath(pagePath)
  if (!page) return null
  let head = page.head ? setMeta(page.head, page.title, page.description || '') : genericHead(pagePath, page.title, page.description || '')
  let body: string = page.body
  if (pagePath === '/') {
    const home = await composeHome(body, await getHomeLayout())
    body = home.body
    // Banner gốc đã ẩn thì không tải trước ảnh của nó.
    if (home.heroHidden) head = head.replace(/<link rel="preload" as="image"[^>]*>/g, '')
  }
  return ok(await renderDocument(pagePath, head, await fillContent(body)))
}

const article: Handler = async (pagePath) => {
  const match = pagePath.match(/^\/kien-thuc\/([a-z0-9-]+)$/)
  const post = match && (await findPostBySlug(match[1]))
  return post ? ok(await renderPostPage(post)) : null
}

const HANDLERS: Handler[] = [catalogList, productDetail, contentPage, article]

async function notFound(pagePath: string): Promise<RenderedPage> {
  const body =
    '<main id="main"><section class="section-space container" style="text-align:center;min-height:50vh;padding-top:80px"><span class="eyebrow">LỖI 404</span><h1>Không tìm thấy trang</h1><p>Trang bạn tìm không tồn tại hoặc đã được chuyển đi.</p><p><a href="/" class="btn btn-gold">Về trang chủ →</a></p></section></main>'
  const head = genericHead(pagePath, 'Không tìm thấy trang | ENOVA', '').replace('content="index, follow"', 'content="noindex"')
  return { status: 404, html: await renderDocument(pagePath, head, body) }
}

export async function renderPath(pagePath: string, query: Query = {}): Promise<RenderedPage> {
  for (const handle of HANDLERS) {
    const page = await handle(pagePath, query)
    if (page) return page
  }
  return notFound(pagePath)
}
