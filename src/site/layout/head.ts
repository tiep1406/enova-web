/** Thẻ <head>: ghi đè tiêu đề, mô tả và tạo head mặc định cho trang không có head riêng. */
import { esc } from '@/shared/html/escape'
import { BASE_PLACEHOLDER } from '@/site/config'
import articleDefaults from '@/site/content/article-defaults.json'

export function setMeta(head: string, title: string, description: string) {
  const t = esc(title)
  const d = esc(description)
  return head
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${t}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + d)
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + t)
    .replace(/(<meta property="og:description" content=")[^"]*/, (_, a) => a + d)
}

export function genericHead(pagePath: string, title: string, description: string, image?: string) {
  const canonical = esc(`${BASE_PLACEHOLDER}${pagePath}`)
  let head = articleDefaults.articleHead
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
    .replace(/<link rel="preload" as="image"[^>]*>/g, '')
    .replace(/<meta property="og:image[^>]*>/g, '')
    .replace(/(<link rel="canonical" href=")[^"]*/, (_, a) => a + canonical)
    .replace(/(<meta property="og:url" content=")[^"]*/, (_, a) => a + canonical)
  head = setMeta(head, title, description)
  if (image) head += `<meta property="og:image" content="${esc(image.startsWith('/') ? BASE_PLACEHOLDER + image : image)}">`
  return head
}
