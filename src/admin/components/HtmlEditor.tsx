'use client'
// Trình soạn thảo trực quan dựa trên contentEditable: giữ nguyên định dạng, bảng và style
// của bài viết sẵn có (các trình soạn thảo theo schema thường làm mất).
import { useEffect, useRef, useState } from 'react'
import { MediaPicker } from './MediaPicker'
import { FormatBar } from './FormatBar'
import { cleanPastedHtml } from './pasteHtml'
import { applyAlign, applyInline } from './textFormat'
import { cx, textarea } from './ui'

const TOOLS: { label: string; title: string; cmd: string; arg?: string }[] = [
  { label: 'Đoạn', title: 'Đoạn văn', cmd: 'formatBlock', arg: 'p' },
  { label: 'H2', title: 'Tiêu đề lớn', cmd: 'formatBlock', arg: 'h2' },
  { label: 'H3', title: 'Tiêu đề nhỏ', cmd: 'formatBlock', arg: 'h3' },
  { label: 'B', title: 'Đậm', cmd: 'bold' },
  { label: 'I', title: 'Nghiêng', cmd: 'italic' },
  { label: 'U', title: 'Gạch chân', cmd: 'underline' },
  { label: '• Danh sách', title: 'Danh sách chấm', cmd: 'insertUnorderedList' },
  { label: '1. Danh sách', title: 'Danh sách số', cmd: 'insertOrderedList' },
  { label: '❝', title: 'Trích dẫn', cmd: 'formatBlock', arg: 'blockquote' },
  { label: '↶', title: 'Hoàn tác', cmd: 'undo' },
  { label: '↷', title: 'Làm lại', cmd: 'redo' },
  { label: 'Xóa định dạng', title: 'Xóa định dạng', cmd: 'removeFormat' },
]

const TABLE =
  '<div class="table-wrap"><table><thead><tr><th>Cột 1</th><th>Cột 2</th></tr></thead><tbody><tr><td>Nội dung</td><td>Nội dung</td></tr></tbody></table></div><p><br></p>'
const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const toolClass = 'rounded-md px-2.5 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5'

export function HtmlEditor({ name, defaultValue = '' }: { name: string; defaultValue?: string }) {
  const [html, setHtml] = useState(defaultValue)
  const [source, setSource] = useState(false)
  const [picking, setPicking] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const range = useRef<Range | null>(null)

  // Chỉ nạp HTML vào vùng soạn thảo khi chuyển chế độ, để không làm nhảy con trỏ.
  useEffect(() => {
    if (!source && ref.current) ref.current.innerHTML = html
  }, [source]) // eslint-disable-line react-hooks/exhaustive-deps

  const sync = () => ref.current && setHtml(ref.current.innerHTML)
  const remember = () => {
    const sel = window.getSelection()
    if (sel?.rangeCount && ref.current?.contains(sel.anchorNode)) range.current = sel.getRangeAt(0).cloneRange()
  }
  const run = (cmd: string, arg?: string) => {
    ref.current?.focus()
    if (range.current) {
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range.current)
    }
    document.execCommand(cmd, false, arg)
    remember()
    sync()
  }
  const format = (apply: (editor: HTMLDivElement) => boolean) => {
    const editor = ref.current
    if (!editor) return
    editor.focus()
    if (range.current) {
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range.current)
    }
    if (!apply(editor)) window.alert('Hãy bôi đen đoạn chữ cần định dạng trước.')
    remember()
    sync()
  }
  const addLink = () => {
    const url = window.prompt('Nhập đường dẫn (https://… hoặc /duong-dan):', 'https://')?.trim()
    if (url && /^(https?:\/\/|\/(?!\/)|tel:|mailto:|#)/i.test(url)) run('createLink', url)
  }

  return (
    <div className="rounded-[10px] border border-gray-300 dark:border-gray-700">
      <input type="hidden" name={name} value={html} />
      <div className="flex flex-wrap items-center gap-1 border-b border-gray-200 bg-gray-50 p-2 dark:border-gray-800 dark:bg-gray-900">
        {!source && (
          <>
            {TOOLS.map((t) => (
              <button
                key={t.title}
                type="button"
                title={t.title}
                className={toolClass}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => run(t.cmd, t.arg)}
              >
                {t.label}
              </button>
            ))}
            <button type="button" className={toolClass} onMouseDown={(e) => e.preventDefault()} onClick={addLink}>
              Link
            </button>
            <button type="button" className={toolClass} onMouseDown={(e) => e.preventDefault()} onClick={() => run('insertHTML', TABLE)}>
              Bảng
            </button>
            <button type="button" className={toolClass} onMouseDown={(e) => e.preventDefault()} onClick={() => setPicking(true)}>
              Ảnh
            </button>
          </>
        )}
        <button
          type="button"
          className={cx(toolClass, 'ml-auto', source && 'bg-brand-50 text-brand-500')}
          aria-pressed={source}
          onClick={() => setSource((v) => !v)}
        >
          {'</> Mã HTML'}
        </button>
        {!source && (
          <FormatBar
            onInline={(prop, value) => format((el) => applyInline(el, prop, value))}
            onAlign={(align) => format((el) => applyAlign(el, align))}
          />
        )}
      </div>
      {source ? (
        <textarea
          className={cx(textarea, 'min-h-[520px] rounded-none border-0 font-mono text-xs')}
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          spellCheck={false}
          aria-label="Mã HTML"
        />
      ) : (
        <div
          ref={ref}
          className="sdx-prose max-h-[640px] min-h-[420px] overflow-auto bg-white p-5 text-gray-800 outline-hidden"
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Nội dung bài viết"
          onInput={sync}
          onKeyUp={remember}
          onMouseUp={remember}
          onBlur={remember}
          // Giữ cấu trúc (tiêu đề, đậm, danh sách, bảng), bỏ màu và phông lạ.
          // Muốn dán chỉ lấy chữ thì bấm Ctrl+Shift+V.
          onPaste={(e) => {
            e.preventDefault()
            const rich = e.clipboardData.getData('text/html')
            const cleaned = rich ? cleanPastedHtml(rich) : ''
            if (cleaned) document.execCommand('insertHTML', false, cleaned)
            else document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
            sync()
          }}
        />
      )}
      {picking && (
        <MediaPicker
          onClose={() => setPicking(false)}
          onPick={(m) => {
            setPicking(false)
            run(
              'insertHTML',
              `<img src="${escapeAttr(m.url)}" alt="${escapeAttr(m.alt)}" style="max-width:100%;height:auto;border-radius:12px;">`,
            )
          }}
        />
      )}
    </div>
  )
}
