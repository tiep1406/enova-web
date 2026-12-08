/**
 * Bố cục trang chủ dạng khối (định dạng cũ, lưu trong global "home"). Trình sửa trực quan chuyển
 * bố cục này vào nội dung trang ở lần xuất bản đầu tiên.
 */
import { encodeBlock, type DynamicBlock } from './codec'
import { mergeLayout, splitSections, type HomeBlock } from './model'
import { renderBlock } from './render'
import { SLIDER_SCRIPT } from './renderers/slider'

/** Banner gốc nằm trước <main>; nó (hoặc slider) vẫn ở đó khi đứng đầu trang. */
function assemble(body: string, layout: HomeBlock[], html: (block: HomeBlock) => string) {
  const { before, mainOpen, sections, after } = splitSections(body)
  const outside = new Set(sections.filter((s) => s.outside).map((s) => s.key))
  const top: string[] = []
  const inside: string[] = []
  for (const block of layout) {
    const leading = !inside.length && (block.type === 'slider' || (block.type === 'section' && outside.has(block.key)))
    ;(leading ? top : inside).push(html(block))
  }
  return before + top.join('') + mainOpen + inside.join('') + after
}

const sectionsByKey = (body: string) => new Map(splitSections(body).sections.map((s) => [s.key, s]))

/** Chuyển bố cục đã lưu thành nội dung trang để sửa bằng trình sửa trực quan. */
export function layoutToBody(body: string, saved: HomeBlock[]) {
  const sections = sectionsByKey(body)
  return assemble(body, mergeLayout(saved, splitSections(body).sections), (block) => {
    if (block.type !== 'section') return encodeBlock(block as DynamicBlock)
    const html = sections.get(block.key)!.html
    return block.hidden ? html.replace(/^(<[\w-]+)/, '$1 data-sx-hidden=""') : html
  })
}

/** Ghép trang chủ theo bố cục đã lưu. Chưa lưu gì thì trả về đúng nội dung gốc. */
export async function composeHome(body: string, saved: HomeBlock[] | null) {
  if (!saved) return { body, heroHidden: false }
  const sections = sectionsByKey(body)
  const layout = mergeLayout(saved, splitSections(body).sections).filter((b) => !b.hidden)
  const heroShown = layout.some((b) => b.type === 'section' && /\bhome-hero\b/.test(b.key))

  const rendered = new Map<HomeBlock, string>()
  let needHeading = !heroShown
  for (const block of layout) {
    if (block.type === 'section') rendered.set(block, sections.get(block.key)!.html)
    else {
      rendered.set(block, await renderBlock(block, needHeading && block.type === 'slider'))
      if (block.type === 'slider') needHeading = false
    }
  }
  const script = layout.some((b) => b.type === 'slider') ? SLIDER_SCRIPT : ''
  return { body: assemble(body, layout, (b) => rendered.get(b)!) + script, heroHidden: !heroShown }
}
