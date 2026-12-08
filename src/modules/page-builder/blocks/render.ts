/**
 * Strategy registry: mỗi loại khối động có một bộ dựng HTML riêng. Thêm loại khối mới chỉ cần
 * khai báo kiểu dữ liệu trong model.ts và đăng ký bộ dựng tại đây.
 */
import { BLOCK_TAG, blockAttr, decodeBlock, isHidden, type DynamicBlock } from './codec'
import { renderAbout } from './renderers/about'
import { renderBanners } from './renderers/banners'
import { renderProducts } from './renderers/products'
import { SLIDER_SCRIPT, renderSlider } from './renderers/slider'

type Renderers = {
  [Type in DynamicBlock['type']]: (block: Extract<DynamicBlock, { type: Type }>, mainHeading: boolean) => string | Promise<string>
}

const RENDERERS: Renderers = {
  slider: renderSlider,
  banners: renderBanners,
  products: renderProducts,
  about: renderAbout,
}

export const renderBlock = async (block: DynamicBlock, mainHeading: boolean) =>
  (RENDERERS[block.type] as (b: DynamicBlock, h: boolean) => string | Promise<string>)(block, mainHeading)

/** Thay mọi thẻ giữ chỗ <div data-sx-block> trong nội dung trang bằng HTML của khối. */
export async function fillBlocks(html: string) {
  const matches = [...html.matchAll(BLOCK_TAG)].filter((m) => blockAttr(m[1]) !== undefined)
  if (!matches.length) return html
  // Trang chưa có tiêu đề chính thì tiêu đề của slider đầu tiên là h1.
  let needHeading = !/<h1\b/.test(html)
  let hasSlider = false
  for (const [tag, attrs] of matches) {
    const block = isHidden(attrs) ? null : decodeBlock(blockAttr(attrs)!)
    let out = ''
    if (block) {
      out = await renderBlock(block, needHeading && block.type === 'slider')
      if (block.type === 'slider') {
        needHeading = false
        hasSlider = true
      }
    }
    html = html.replace(tag, () => out)
  }
  return hasSlider && !html.includes(SLIDER_SCRIPT) ? html + SLIDER_SCRIPT : html
}
