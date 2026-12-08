/** Gắn sự kiện sửa trực tiếp vào tài liệu của khung xem trước. */
import { lockedRoot, textHost } from './canvas'

export type FrameApi = {
  select: (el: HTMLElement | null) => void
  changed: () => void
  travel: (step: -1 | 1) => void
  stopEditing: () => void
}

type Context = {
  /** Luôn trỏ tới bản mới nhất của các thao tác trong React. */
  api: { current: FrameApi }
  /** Thẻ đang được gõ chữ. */
  host: { current: HTMLElement | null }
  timer: { current: ReturnType<typeof setTimeout> | undefined }
  setEditing: (editing: boolean) => void
  setDirty: (dirty: boolean) => void
  refresh: () => void
}

export function attachFrameEvents(d: Document, c: HTMLElement, { api, host, timer, setEditing, setDirty, refresh }: Context) {
  d.addEventListener(
    'click',
    (e) => {
      const target = e.target as HTMLElement
      e.preventDefault()
      if (!c.contains(target) || target === c || target.tagName === 'MAIN') return api.current.select(null)
      // Mở câu hỏi để sửa câu trả lời; trạng thái đóng/mở không được lưu.
      const summary = target.closest('summary')
      if (summary && summary.parentElement && !summary.parentElement.hasAttribute('open')) {
        summary.parentElement.setAttribute('open', '')
        summary.parentElement.setAttribute('data-sdx-opened', '')
      }
      const locked = lockedRoot(c, target)
      if (locked) return api.current.select(locked)
      if (host.current?.contains(target)) return
      const text = target.tagName === 'IMG' ? null : textHost(c, target)
      if (!text) return api.current.select(target)
      api.current.select(text)
      host.current = text
      text.setAttribute('contenteditable', 'true')
      text.setAttribute('spellcheck', 'false')
      text.focus()
      const caret = d.caretRangeFromPoint?.(e.clientX, e.clientY)
      if (caret && text.contains(caret.startContainer)) {
        const s = d.getSelection()
        s?.removeAllRanges()
        s?.addRange(caret)
      }
      setEditing(true)
    },
    true,
  )
  d.addEventListener('input', () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => api.current.changed(), 500)
    setDirty(true)
  })
  d.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase()
    if ((e.ctrlKey || e.metaKey) && (key === 'z' || key === 'y')) {
      e.preventDefault()
      api.current.travel(key === 'y' || e.shiftKey ? 1 : -1)
    } else if (key === 'escape') api.current.stopEditing()
    else if (key === 'enter' && host.current) {
      e.preventDefault()
      d.execCommand('insertLineBreak')
    } else if (key === ' ' && host.current && /^(BUTTON|SUMMARY)$/.test(host.current.tagName)) {
      e.preventDefault()
      d.execCommand('insertText', false, ' ')
    }
  })
  d.addEventListener('paste', (e) => {
    e.preventDefault()
    if (host.current) d.execCommand('insertText', false, e.clipboardData?.getData('text/plain') || '')
  })
  d.addEventListener('submit', (e) => e.preventDefault(), true)
  d.addEventListener('dragstart', (e) => e.preventDefault())
  d.addEventListener('drop', (e) => e.preventDefault())
  d.addEventListener('scroll', () => refresh(), { passive: true })
}
