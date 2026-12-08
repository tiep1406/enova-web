/**
 * Mã nội dung dạng {{TÊN:tham số}} trong trang được thay bằng dữ liệu thật. Mỗi mã có một bộ phân
 * giải riêng (strategy); thêm mã mới chỉ cần thêm một mục vào RESOLVERS.
 */
import { calculatorHtml } from '@/modules/calculator/view'
import { getCalcConfig } from '@/modules/calculator/repository'
import { listShowcaseProducts } from '@/modules/catalog/catalog.repository'
import { productCard } from '@/modules/catalog/views/product-card'
import { listPublishedPosts, listVisibleProjects } from '@/modules/content/content.repository'
import { fillBlocks } from '@/modules/page-builder/blocks/render'
import { newsCard, projectCard } from './views/cards'

type Resolver = (argument: string) => Promise<string>

const inCategory = (product: any, name: string) => (product.categories || []).some((c: any) => c?.title === name)

const RESOLVERS: Record<string, Resolver> = {
  ENOVA_CALC: async () => calculatorHtml(await getCalcConfig()),

  PROJECTS: async () => (await listVisibleProjects()).map(projectCard).join(''),

  /** {{POSTS:latest=3}} cho trang chủ; giá trị khác liệt kê toàn bộ. */
  POSTS: async (argument) => {
    const posts = (await listPublishedPosts()).filter((p) => p.showInList && p.category !== 'Dự án')
    const latest = argument.match(/^latest=(\d+)$/)
    return latest
      ? posts
          .slice(0, Number(latest[1]))
          .map((p) => newsCard(p, 'home'))
          .join('')
      : posts.map((p) => newsCard(p, 'list')).join('')
  },

  /** {{PRODUCTS:category=Tên}}, {{PRODUCTS:names=A|B}} hoặc toàn bộ nhóm đầu danh sách. */
  PRODUCTS: async (argument) => {
    const all = await listShowcaseProducts()
    if (argument.startsWith('category='))
      return all
        .filter((p) => inCategory(p, argument.slice(9)))
        .map(productCard)
        .join('')
    if (argument.startsWith('names=')) {
      const names = argument.slice(6).split('|')
      return all
        .filter((p) => names.includes(p.name))
        .map(productCard)
        .join('')
    }
    return all.map(productCard).join('')
  },

  PRODUCT_COUNT: async (argument) => {
    const all = await listShowcaseProducts()
    return String(argument === 'Tất cả' ? all.length : all.filter((p) => inCategory(p, argument)).length)
  },
}

export const TOKEN_PATTERN = new RegExp(`\\{\\{(?:${Object.keys(RESOLVERS).join('|')})(?::[^}]*)?\\}\\}`, 'g')

async function resolveToken(token: string) {
  const [, name, argument = ''] = token.match(/^\{\{(\w+)(?::(.*))?\}\}$/s)!
  return RESOLVERS[name](argument.replace(/&amp;/g, '&'))
}

/** Dựng toàn bộ phần động (khối và mã) trong nội dung một trang. */
export async function fillContent(source: string) {
  let html = await fillBlocks(source)
  for (const token of [...new Set(html.match(TOKEN_PATTERN) || [])]) {
    const value = await resolveToken(token)
    html = html.split(token).join(value)
  }
  return html
}
