import { ALLOWED_STYLES } from '@/shared/html/rich-style'

// Làm sạch nội dung dán từ Word, Google Docs hoặc trang web: giữ tiêu đề, chữ đậm/nghiêng,
// danh sách, bảng và link; bỏ màu nền, màu chữ, phông và mã riêng của phần mềm soạn thảo.

const KEEP = new Set([
  'P',
  'H2',
  'H3',
  'H4',
  'UL',
  'OL',
  'LI',
  'STRONG',
  'EM',
  'U',
  'S',
  'SUB',
  'SUP',
  'BR',
  'HR',
  'A',
  'IMG',
  'TABLE',
  'THEAD',
  'TBODY',
  'TFOOT',
  'TR',
  'TH',
  'TD',
  'CAPTION',
  'BLOCKQUOTE',
])
const RENAME: Record<string, string> = { B: 'STRONG', I: 'EM', H1: 'H2', H5: 'H4', H6: 'H4', STRIKE: 'S', DIV: 'P' }
const DROP = 'script,style,meta,link,title,xml,iframe,object,embed,form,input,button,select,textarea,svg'
const BLOCKS = 'p,div,ul,ol,table,h1,h2,h3,h4,h5,h6,blockquote,hr'

/** Word dán danh sách thành các đoạn văn kèm ký hiệu; chuyển lại thành danh sách thật. */
function wordLists(doc: Document) {
  const items = [...doc.body.querySelectorAll('p')].filter((p) => /mso-list\s*:/i.test(p.getAttribute('style') || ''))
  let list: HTMLElement | null = null
  let last: Element | null = null
  for (const p of items) {
    const marker = [...p.querySelectorAll('span')].find((s) => /mso-list\s*:\s*ignore/i.test(s.getAttribute('style') || ''))
    const ordered = /^\s*(\d+|[a-z]|[ivx]+)[.)]/i.test(marker?.textContent || '')
    marker?.remove()
    const tag = ordered ? 'OL' : 'UL'
    if (!list || list.tagName !== tag || p.previousElementSibling !== last) {
      list = doc.createElement(tag)
      p.before(list)
    }
    const li = doc.createElement('li')
    li.append(...p.childNodes)
    list.append(li)
    last = list
    p.remove()
  }
}

export function cleanPastedHtml(raw: string): string {
  const doc = new DOMParser().parseFromString(raw, 'text/html')
  doc.body.querySelectorAll(DROP).forEach((el) => el.remove())
  wordLists(doc)
  const out = document.implementation.createHTMLDocument('')

  const keepFormat = (from: HTMLElement, to: HTMLElement) => {
    to.setAttribute('data-fmt', '')
    for (const [prop, patterns] of Object.entries(ALLOWED_STYLES)) {
      const value = from.style.getPropertyValue(prop)
      if (value && patterns.some((p) => p.test(value))) to.style.setProperty(prop, value)
    }
  }

  const walk = (node: Node, parent: Element) => {
    if (node.nodeType === 3) {
      const text = (node.textContent || '').replace(/[\r\n\t]+/g, ' ')
      // Bỏ khoảng trắng thừa nằm giữa các thẻ cấu trúc.
      if (text.trim() || !/^(BODY|UL|OL|TABLE|THEAD|TBODY|TFOOT|TR)$/.test(parent.tagName)) parent.appendChild(out.createTextNode(text))
      return
    }
    if (node.nodeType !== 1) return
    const el = node as HTMLElement
    if (el.tagName.includes(':') && !el.textContent?.trim()) return // thẻ riêng của Office, ví dụ <o:p>
    let tag = RENAME[el.tagName] || el.tagName
    const style = el.getAttribute('style') || ''

    // Google Docs bọc cả nội dung trong <b style="font-weight:normal">.
    if (tag === 'STRONG' && /font-weight\s*:\s*(normal|400)/i.test(style)) tag = 'SPAN'
    // Khối chứa khối khác (div bao ngoài) thì chỉ lấy phần bên trong.
    if (tag === 'P' && el.querySelector(BLOCKS)) tag = 'SPAN'
    // Đoạn văn trong ô bảng hoặc mục danh sách không cần thẻ <p> riêng.
    if (tag === 'P' && /^(LI|TD|TH)$/.test(parent.tagName)) {
      if (parent.childNodes.length) parent.appendChild(out.createElement('br'))
      tag = 'SPAN'
    }

    let target: Element = parent
    if (KEEP.has(tag)) {
      const next = out.createElement(tag.toLowerCase())
      if (tag === 'A') {
        const href = el.getAttribute('href') || ''
        if (/^(https?:\/\/|\/(?!\/)|tel:|mailto:)/i.test(href)) next.setAttribute('href', href)
      }
      if (tag === 'IMG') {
        // Ảnh nằm trong máy (file:, data:, blob:) không dùng được trên web.
        const src = el.getAttribute('src') || ''
        if (!/^(https?:\/\/|\/(?!\/))/i.test(src)) return
        next.setAttribute('src', src)
        next.setAttribute('alt', el.getAttribute('alt') || '')
        next.setAttribute('style', 'max-width:100%;height:auto')
      }
      if (tag === 'TD' || tag === 'TH') {
        for (const name of ['colspan', 'rowspan']) {
          const v = Number(el.getAttribute(name))
          if (v > 1) next.setAttribute(name, String(v))
        }
      }
      // Nội dung chép từ chính trình soạn thảo này thì giữ định dạng đã chọn.
      if (el.hasAttribute('data-fmt')) keepFormat(el, next)
      parent.appendChild(next)
      target = next
    } else if (el.tagName === 'SPAN' && el.hasAttribute('data-fmt')) {
      const next = out.createElement('span')
      keepFormat(el, next)
      parent.appendChild(next)
      target = next
    }
    // Chữ đậm/nghiêng khai bằng style (Google Docs).
    for (const [pattern, name] of [
      [/font-weight\s*:\s*(bold|[6-9]00)/i, 'strong'],
      [/font-style\s*:\s*italic/i, 'em'],
    ] as const) {
      if (el.tagName === 'SPAN' && pattern.test(style)) {
        const wrap = out.createElement(name)
        target.appendChild(wrap)
        target = wrap
      }
    }
    el.childNodes.forEach((child) => walk(child, target))
  }
  doc.body.childNodes.forEach((child) => walk(child, out.body))

  // Dọn đoạn trống và bọc bảng để cuộn ngang được trên điện thoại.
  out.body.querySelectorAll('p,h2,h3,h4,strong,em').forEach((el) => {
    if (!el.textContent?.trim() && !el.querySelector('img,br')) el.remove()
  })
  out.body.querySelectorAll('table').forEach((table) => {
    if (table.parentElement?.closest('table')) return
    const wrap = out.createElement('div')
    wrap.className = 'table-wrap'
    table.before(wrap)
    wrap.append(table)
  })
  return out.body.innerHTML.trim()
}
