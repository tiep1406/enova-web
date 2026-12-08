// Áp dụng phông, cỡ, màu và căn lề cho phần đang chọn trong vùng soạn thảo.
// Tự bọc từng đoạn chữ (không dùng execCommand vì lệnh đó xóa mất định dạng đã chọn trước).

export type InlineProp = 'color' | 'background-color' | 'font-size' | 'font-family'

/** Các nút chữ nằm trong vùng chọn; cắt đôi ở hai đầu để chỉ lấy đúng phần đã bôi đen. */
function selectedTexts(editor: HTMLElement, range: Range) {
  const walker = editor.ownerDocument.createTreeWalker(editor, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) if (range.intersectsNode(n)) nodes.push(n)
  const { startContainer, startOffset, endContainer, endOffset } = range
  return nodes
    .map((node) => {
      const from = node === startContainer ? startOffset : 0
      const to = node === endContainer ? endOffset : node.length
      if (to <= from) return null
      if (to < node.length) node.splitText(to)
      return from > 0 ? node.splitText(from) : node
    })
    .filter((node): node is Text => {
      if (!node) return false
      // Bỏ khoảng trắng nằm giữa các thẻ bảng hoặc danh sách.
      return Boolean(node.textContent?.trim()) || !/^(UL|OL|TABLE|THEAD|TBODY|TFOOT|TR|DIV)$/.test(node.parentElement?.tagName || '')
    })
}

/** Bọc phần chữ đang chọn bằng <span data-fmt style="…">. Trả về false nếu chưa bôi đen chữ nào. */
export function applyInline(editor: HTMLElement, prop: InlineProp, value: string) {
  const doc = editor.ownerDocument
  const selection = doc.getSelection()
  if (!selection?.rangeCount || selection.isCollapsed || !editor.contains(selection.anchorNode)) return false
  const texts = selectedTexts(editor, selection.getRangeAt(0))
  if (!texts.length) return false
  const spans = texts.map((text) => {
    const parent = text.parentElement!
    // Đoạn chữ đã có span định dạng riêng thì chỉ thêm thuộc tính vào đó.
    if (parent !== editor && parent.tagName === 'SPAN' && parent.hasAttribute('data-fmt') && parent.childNodes.length === 1) {
      parent.style.setProperty(prop, value)
      return parent
    }
    const span = doc.createElement('span')
    span.setAttribute('data-fmt', '')
    span.style.setProperty(prop, value)
    text.replaceWith(span)
    span.append(text)
    return span
  })
  // Giữ nguyên vùng chọn để áp dụng tiếp định dạng khác.
  const range = doc.createRange()
  range.setStart(spans[0].firstChild!, 0)
  const last = spans[spans.length - 1].firstChild as Text
  range.setEnd(last, last.length)
  selection.removeAllRanges()
  selection.addRange(range)
  return true
}

const BLOCK = 'p,h1,h2,h3,h4,h5,h6,li,td,th,blockquote,div,figure,figcaption'

export function applyAlign(editor: HTMLElement, align: 'left' | 'center' | 'right' | 'justify') {
  const find = () => {
    const selection = editor.ownerDocument.getSelection()
    if (!selection?.rangeCount || !editor.contains(selection.anchorNode)) return []
    const range = selection.getRangeAt(0)
    const hits = [...editor.querySelectorAll<HTMLElement>(BLOCK)].filter((el) => range.intersectsNode(el))
    // Chỉ lấy khối trong cùng.
    return hits.filter((el) => !hits.some((other) => other !== el && el.contains(other)))
  }
  let blocks = find()
  if (!blocks.length) {
    editor.ownerDocument.execCommand('formatBlock', false, 'p')
    blocks = find()
  }
  for (const el of blocks) {
    el.setAttribute('data-fmt', '')
    el.style.textAlign = align
  }
  return blocks.length > 0
}
