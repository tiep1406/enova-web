// Thao tác trên nội dung trang trong khung xem trước.
import { BLOCK_NAMES, type HomeBlock } from '@/modules/page-builder/blocks/model'
import type { SwapMark } from '@/modules/page-builder/preview'

export const getCanvas = (doc: Document) => doc.getElementById('sdx-canvas') as HTMLElement

const isTag = (el: Element, ...names: string[]) => names.includes(el.tagName.toUpperCase())

/** Các khối cấp một: con của vùng nội dung, riêng <main> thì lấy các con của nó. */
export function topBlocks(canvas: HTMLElement): HTMLElement[] {
  return ([...canvas.children] as HTMLElement[])
    .flatMap((el) => (isTag(el, 'MAIN') ? ([...el.children] as HTMLElement[]) : [el]))
    .filter((el) => !isTag(el, 'SCRIPT', 'STYLE', 'LINK'))
}

export const blockOf = (canvas: HTMLElement, el: Element | null) => topBlocks(canvas).find((b) => b === el || b.contains(el)) || null

export function dynamicData(el: Element): HomeBlock | null {
  try {
    return JSON.parse(el.getAttribute('data-sx-block') || '')
  } catch {
    return null
  }
}

const clip = (s: string, n = 60) => (s.length > n ? s.slice(0, n) + '…' : s)
const cleanText = (el: Element) =>
  (el.textContent || '')
    .replace(/[\u2062\u2063]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/** Chữ của một phần tử, có khoảng trắng giữa các thẻ con để tên khối không bị dính chữ. */
function spacedText(el: Element) {
  const parts: string[] = []
  const walker = el.ownerDocument.createTreeWalker(el, 4 /* chỉ nút chữ */)
  for (let n = walker.nextNode(); n && parts.join(' ').length < 120; n = walker.nextNode()) parts.push(n.textContent || '')
  return parts
    .join(' ')
    .replace(/[\u2062\u2063]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function blockLabel(el: HTMLElement): string {
  const data = dynamicData(el)
  if (data) {
    const title = data.type === 'slider' ? data.slides[0]?.title : data.type === 'section' ? '' : data.title
    return `${BLOCK_NAMES[data.type]}${title ? `: ${clip(title)}` : ''}`
  }
  const heading = el.querySelector('h1,h2,h3')
  if (heading && cleanText(heading)) return clip(spacedText(heading))
  if (el.classList.contains('home-hero')) return 'Banner đầu trang'
  if (el.classList.contains('home-process-wrap')) return 'Quy trình triển khai'
  return clip(spacedText(el)) || el.className || el.tagName.toLowerCase()
}

/** Phần không sửa bên trong: nội dung tự động, biểu mẫu, hình vẽ, video. */
export function lockedRoot(canvas: HTMLElement, el: Element): HTMLElement | null {
  let found: Element | null = null
  for (let node: Element | null = el; node && node !== canvas; node = node.parentElement) {
    if (node.hasAttribute('data-sx-lock') || isTag(node, 'FORM', 'SVG', 'IFRAME', 'VIDEO', 'SELECT')) found = node
  }
  if (!found) return null
  // <sx-token> không có khung riêng nên chọn thẻ bao quanh nó.
  return (found.tagName === 'SX-TOKEN' && found.parentElement !== canvas ? found.parentElement : found) as HTMLElement
}

const hasOwnText = (el: Element) => [...el.childNodes].some((n) => n.nodeType === 3 && cleanText(n as unknown as Element))

/** Thẻ sẽ được gõ chữ trực tiếp khi bấm vào một vị trí. */
export function textHost(canvas: HTMLElement, el: Element): HTMLElement | null {
  if (!hasOwnText(el)) return null
  let host = el
  while (host.parentElement && host.parentElement !== canvas && hasOwnText(host.parentElement)) host = host.parentElement
  return isTag(host, 'MAIN', 'UL', 'OL', 'TABLE', 'TBODY', 'TR') ? null : (host as HTMLElement)
}

const KINDS: Record<string, string> = {
  IMG: 'Ảnh',
  A: 'Liên kết / nút',
  BUTTON: 'Nút',
  H1: 'Tiêu đề chính',
  H2: 'Tiêu đề',
  H3: 'Tiêu đề nhỏ',
  H4: 'Tiêu đề nhỏ',
  P: 'Đoạn văn',
  SPAN: 'Chữ',
  STRONG: 'Chữ',
  SMALL: 'Chữ',
  LI: 'Dòng danh sách',
  UL: 'Danh sách',
  OL: 'Danh sách',
  TABLE: 'Bảng',
  TR: 'Hàng của bảng',
  TD: 'Ô bảng',
  TH: 'Ô tiêu đề bảng',
  DETAILS: 'Câu hỏi',
  SUMMARY: 'Câu hỏi',
  ARTICLE: 'Thẻ nội dung',
  SECTION: 'Khối',
  SVG: 'Biểu tượng',
  FORM: 'Biểu mẫu',
  FIGURE: 'Ảnh kèm chú thích',
}
export function elementKind(el: HTMLElement) {
  if (el.hasAttribute('data-sx-block')) return 'Khối tự động'
  if (el.hasAttribute('data-sx-lock') || el.querySelector(':scope > sx-token')) return 'Phần tự động'
  return KINDS[el.tagName.toUpperCase()] || 'Khung'
}

/** Bỏ mọi dấu vết của trình soạn thảo, trả về đúng dạng nội dung được lưu. */
export function serialize(canvas: HTMLElement, marks: SwapMark[]) {
  const copy = canvas.cloneNode(true) as HTMLElement
  for (const el of [copy, ...copy.querySelectorAll('*')]) {
    // Câu hỏi được mở tạm để sửa thì đóng lại như cũ.
    if (el.hasAttribute('data-sdx-opened')) {
      el.removeAttribute('open')
      el.removeAttribute('data-sdx-opened')
    }
    for (const name of ['data-sdx-selected', 'data-sdx-block', 'data-sdx-drop', 'contenteditable', 'spellcheck']) el.removeAttribute(name)
  }
  copy.querySelectorAll('[data-sx-block]').forEach((el) => {
    el.innerHTML = ''
    el.removeAttribute('data-sx-lock')
  })
  copy.querySelectorAll('sx-token').forEach((el) => el.replaceWith(copy.ownerDocument.createTextNode(el.getAttribute('data-token') || '')))
  let html = copy.innerHTML
  // Trả số điện thoại, email về giá trị gốc; chỗ người dùng đã sửa thì giữ như họ gõ.
  for (const m of [...marks].reverse()) html = html.split(m.shown).join(m.source)
  return html.replace(/\u2063+\u2062|[\u2062\u2063]/g, '')
}

/** Bản sao để nhân bản: bỏ id để không trùng, bỏ dấu chọn. */
export function duplicate(el: HTMLElement) {
  const copy = el.cloneNode(true) as HTMLElement
  for (const node of [copy, ...copy.querySelectorAll<HTMLElement>('*')]) {
    for (const name of ['data-sdx-selected', 'data-sdx-block', 'contenteditable']) node.removeAttribute(name)
    if (node.id && !node.closest('svg')) node.removeAttribute('id')
  }
  // Trang chỉ nên có một tiêu đề chính.
  el.after(copy)
  return copy
}

/** Chuyển một khối tới trước hoặc sau khối khác. */
export function moveBlock(block: HTMLElement, target: HTMLElement, after: boolean) {
  if (block === target) return false
  target.parentElement!.insertBefore(block, after ? target.nextSibling : target)
  return true
}

/** Đổi chỗ khối với khối liền trước (-1) hoặc liền sau (+1), kể cả khi vượt qua ranh giới <main>. */
export function stepBlock(canvas: HTMLElement, block: HTMLElement, step: -1 | 1) {
  const blocks = topBlocks(canvas)
  const target = blocks[blocks.indexOf(block) + step]
  return target ? moveBlock(block, target, step > 0) : false
}

export function insertBlock(canvas: HTMLElement, html: string, after: HTMLElement | null) {
  const box = canvas.ownerDocument.createElement('div')
  box.innerHTML = html.trim()
  const block = box.firstElementChild as HTMLElement
  if (after) after.after(block)
  else (canvas.querySelector(':scope > main') || canvas).append(block)
  return block
}

export function toggleHidden(el: HTMLElement) {
  const hidden = !el.hasAttribute('data-sx-hidden')
  el.toggleAttribute('data-sx-hidden', hidden)
  const data = dynamicData(el) as any
  if (data) {
    if (hidden) data.hidden = true
    else delete data.hidden
    el.setAttribute('data-sx-block', JSON.stringify(data))
  }
}
