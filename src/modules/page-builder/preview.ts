/**
 * Khung xem trước của trình sửa trực quan: dựng trang giống website thật, nhưng phần tự động được
 * khóa và mọi script bị loại bỏ.
 */
import { BLOCK_TAG, blockAttr, decodeBlock, isHidden } from '@/modules/page-builder/blocks/codec'
import { renderBlock } from '@/modules/page-builder/blocks/render'
import { getSettings } from '@/modules/appearance/appearance.repository'
import { OVERRIDE_STYLESHEETS } from '@/site/config'
import { renderShell, resolveBaseUrl } from '@/site/document'
import { contactSwaps } from '@/site/layout/contact'
import { genericHead, setMeta } from '@/site/layout/head'
import { TOKEN_PATTERN, fillContent } from '@/site/tokens'

// Ký tự vô hình đánh dấu chỗ đã thay số điện thoại, để khi lưu trả về đúng nội dung gốc.
const SEP = String.fromCharCode(0x2063)
const END = String.fromCharCode(0x2062)
export type SwapMark = { shown: string; source: string }

const EDITOR_STYLE = `<meta http-equiv="Content-Security-Policy" content="script-src 'none'; form-action 'none'"><style>
  .site-header{position:static!important}
  .pc-floating-contact-dock,.mobile-sticky-bottom,.cookie-banner,#floating-chat-modal,.skip-link{display:none!important}
  body>.topbar,body>.site-header,body>footer,body>.mobile-drawer{pointer-events:none;opacity:.55}
  #sdx-canvas{display:contents}
  #sdx-canvas [data-sx-hidden]{display:revert!important;opacity:.3;outline:2px dashed #f59e0b;outline-offset:-2px}
  #sdx-canvas div[data-sx-block]:empty{min-height:80px}
  #sdx-canvas [data-sdx-block]{outline:2px dashed #0ea5e9;outline-offset:-2px}
  #sdx-canvas [data-sdx-selected]{outline:3px solid #0ea5e9!important;outline-offset:-3px}
  #sdx-canvas [data-sdx-drop=before]{box-shadow:inset 0 6px 0 #f97316}
  #sdx-canvas [data-sdx-drop=after]{box-shadow:inset 0 -6px 0 #f97316}
  #sdx-canvas [contenteditable=true]{cursor:text}
  #sdx-canvas a,#sdx-canvas button,#sdx-canvas summary{cursor:pointer}
</style>`

const attribute = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

export async function editorBlockHtml(data: string) {
  const block = decodeBlock(data)
  return block ? renderBlock({ ...block, hidden: false }, false) : '<p class="container">Khối bị lỗi dữ liệu. Hãy xóa và thêm lại.</p>'
}

/** Hiển thị dữ liệu thật cho các mã {{...}} nhưng giữ lại mã gốc để lưu. */
export async function editorTokens(source: string) {
  let canvas = source
  for (const token of [...new Set(source.match(TOKEN_PATTERN) || [])]) {
    const filled = await fillContent(token)
    canvas = canvas
      .split(token)
      .join(
        `<sx-token data-token="${attribute(token.replace(/&amp;/g, '&'))}" data-sx-lock="" style="display:contents">${filled}</sx-token>`,
      )
  }
  return canvas
}

async function editorCanvas(source: string) {
  let canvas = source
  for (const [tag, attrs] of [...source.matchAll(BLOCK_TAG)].filter((m) => blockAttr(m[1]) !== undefined)) {
    const data = blockAttr(attrs)!
    const inner = await editorBlockHtml(data)
    canvas = canvas.replace(
      tag,
      () => `<div data-sx-block="${data}" data-sx-lock=""${isHidden(attrs) ? ' data-sx-hidden=""' : ''}>${inner}</div>`,
    )
  }
  return editorTokens(canvas)
}

export async function renderEditorFrame(pagePath: string, head: string, source: string) {
  let canvas = await editorCanvas(source)
  const marks: SwapMark[] = []
  contactSwaps(await getSettings()).forEach(([from, to], i) => {
    const shown = to + SEP.repeat(i + 1) + END
    canvas = canvas.split(from).join(shown)
    marks.push({ shown, source: from })
  })

  const placeholder = '<!--sdx-canvas-->'
  const shell = await renderShell(
    pagePath,
    `${resolveBaseUrl(head)}${OVERRIDE_STYLESHEETS}${EDITOR_STYLE}`,
    `<div id="sdx-canvas">${placeholder}</div>`,
  )
  const html = shell.replace(placeholder, () => canvas).replace(/<script\b[\s\S]*?<\/script>/gi, '')
  return { html, marks }
}

export const editorHead = (pagePath: string, head: string | null | undefined, title: string, description: string) =>
  head ? setMeta(head, title, description) : genericHead(pagePath, title, description)
