// Khối động (slider, nhóm banner, nhóm sản phẩm...) nằm trong nội dung trang dưới dạng
// <div data-sx-block="{…JSON…}"></div>. Website dựng khối này khi hiển thị.
import { normalizeHome, type HomeBlock } from './model'

export type DynamicBlock = Exclude<HomeBlock, { type: 'section' }>

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const decodeAttr = (s: string) =>
  s.replace(/&(quot|lt|gt|#39|nbsp|amp);/g, (_, name) => ({ quot: '"', lt: '<', gt: '>', '#39': "'", nbsp: ' ', amp: '&' })[name as 'amp'])

export const blockData = (block: DynamicBlock) => JSON.stringify(block)

export const encodeBlock = (block: DynamicBlock) =>
  `<div data-sx-block="${escapeAttr(blockData(block))}"${block.hidden ? ' data-sx-hidden=""' : ''}></div>`

/** Thẻ giữ chỗ: một <div> rỗng có thuộc tính data-sx-block. */
export const BLOCK_TAG = /<div\b((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*><\/div>/g

export const blockAttr = (attrs: string) => attrs.match(/\sdata-sx-block="([^"]*)"/)?.[1]
export const isHidden = (attrs: string) => /\sdata-sx-hidden(=|\s|$)/.test(attrs)

/** Đọc và kiểm tra dữ liệu khối. Trả về null nếu dữ liệu hỏng. */
export function parseBlock(data: string): DynamicBlock | null {
  try {
    const block = normalizeHome([JSON.parse(data)])[0]
    return block.type === 'section' ? null : block
  } catch {
    return null
  }
}

export const decodeBlock = (attr: string) => parseBlock(decodeAttr(attr))
