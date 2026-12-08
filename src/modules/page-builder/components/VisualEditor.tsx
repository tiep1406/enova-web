'use client'
/* eslint-disable @next/next/no-img-element */
/**
 * Trình sửa trang trực quan. Component này giữ trạng thái và điều phối; phần hiển thị nằm trong
 * các component con, thao tác trên cây DOM của trang nằm trong canvas.ts.
 */
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

import { input, label, textarea } from '@/admin/components/ui'
import type { Option } from '@/admin/resources'
import { HREF } from '@/modules/appearance/menu'
import type { ProductPick } from '@/modules/catalog/actions'
import type { MediaItem } from '@/modules/media/media.types'
import {
  discardDraftAction,
  frameAction,
  listVersionsAction,
  openEditorAction,
  previewBlockAction,
  publishPageAction,
  saveDraftAction,
  snippetAction,
  versionContentAction,
  type EditorData,
  type PageContent,
} from '@/modules/page-builder/actions'
import { BlockList } from './BlockList'
import { BlockToolbar } from './BlockToolbar'
import { blockLabel, blockOf, duplicate, getCanvas, insertBlock, serialize, stepBlock, toggleHidden, topBlocks } from './canvas'
import { EditorDialogs, type Dialog } from './EditorDialogs'
import { EditorHeader, type Device } from './EditorHeader'
import { attachFrameEvents } from './frame-events'
import { Inspector } from './Inspector'
import { TextToolbar } from './TextToolbar'
import { blockDragHandler } from './useBlockDrag'

type Props = { initial: EditorData; categories: Option[]; picked: ProductPick[]; links: { href: string; label: string }[] }

const DESKTOP = 1280
const MOBILE = 390

/** Nội dung đang có trong khung, giữ nguyên mọi thứ trừ dấu chọn (dùng cho hoàn tác). */
function snapshot(canvas: HTMLElement) {
  const copy = canvas.cloneNode(true) as HTMLElement
  copy
    .querySelectorAll('*')
    .forEach((el) =>
      ['data-sdx-selected', 'data-sdx-block', 'data-sdx-drop', 'contenteditable', 'spellcheck'].forEach((a) => el.removeAttribute(a)),
    )
  return copy.innerHTML
}

export function VisualEditor({ initial, categories, picked, links }: Props) {
  const [page, setPage] = useState(initial)
  const [frameKey, setFrameKey] = useState(0)
  const [title, setTitle] = useState(initial.title)
  const [description, setDescription] = useState(initial.description)
  const [device, setDevice] = useState<Device>('desktop')
  const [dialog, setDialog] = useState<Dialog>(null)
  const [message, setMessage] = useState<{ ok?: string; error?: string }>(
    initial.converted
      ? { ok: 'Bố cục bạn đã lưu ở mục “Trang chủ” trước đây đã được đưa vào đây. Bấm “Xuất bản” để áp dụng.' }
      : initial.hasDraft
        ? { ok: 'Đang mở bản nháp chưa xuất bản.' }
        : {},
  )
  const [busy, setBusy] = useState('')
  const [hasDraft, setHasDraft] = useState(initial.hasDraft)
  const [dirty, setDirty] = useState(false)
  const [editing, setEditing] = useState(false)
  const [, setTick] = useState(0)
  const [size, setSize] = useState({ width: 1000, height: 700 })
  const [names] = useState(() => new Map(picked.map((p) => [p.id, p.name])))

  const frameRef = useRef<HTMLIFrameElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const selected = useRef<HTMLElement | null>(null)
  const host = useRef<HTMLElement | null>(null)
  const history = useRef<{ stack: string[]; index: number }>({ stack: [], index: 0 })
  const saved = useRef('')
  const forceDirty = useRef(initial.converted)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const meta = useRef({ title: initial.title, description: initial.description })
  const marks = useRef(initial.marks)
  meta.current = { title, description }
  marks.current = page.marks

  const doc = () => frameRef.current?.contentDocument || null
  const canvas = () => {
    const d = doc()
    return d ? getCanvas(d) : null
  }
  const content = (): PageContent => ({ ...meta.current, body: serialize(canvas()!, marks.current) })
  const keyOf = (c: PageContent) => JSON.stringify([c.title, c.description, c.body])
  const refresh = () => setTick((t) => t + 1)

  const checkDirty = useCallback(() => {
    const c = canvas()
    if (c) setDirty(forceDirty.current || keyOf(content()) !== saved.current)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /** Ghi nhận thay đổi: thêm mốc hoàn tác và cập nhật trạng thái. */
  const changed = useCallback(() => {
    clearTimeout(timer.current)
    const c = canvas()
    if (!c) return
    const now = snapshot(c)
    const h = history.current
    if (now !== h.stack[h.index]) {
      h.stack = [...h.stack.slice(0, h.index + 1), now].slice(-60)
      h.index = h.stack.length - 1
    }
    setMessage({})
    checkDirty()
    refresh()
  }, [checkDirty]) // eslint-disable-line react-hooks/exhaustive-deps

  const stopEditing = () => {
    if (!host.current) return
    host.current.removeAttribute('contenteditable')
    host.current.removeAttribute('spellcheck')
    host.current = null
    setEditing(false)
  }

  const select = (el: HTMLElement | null) => {
    const c = canvas()
    if (!c) return
    if (el !== host.current) stopEditing()
    c.querySelectorAll('[data-sdx-selected],[data-sdx-block]').forEach((n) => {
      n.removeAttribute('data-sdx-selected')
      n.removeAttribute('data-sdx-block')
    })
    selected.current = el
    if (el) {
      el.setAttribute('data-sdx-selected', '')
      const block = blockOf(c, el)
      if (block && block !== el) block.setAttribute('data-sdx-block', '')
    }
    refresh()
  }

  const travel = (step: -1 | 1) => {
    if ((clearTimeout(timer.current), step < 0)) changed() // lưu phần đang gõ dở trước khi lùi
    const h = history.current
    const next = h.index + step
    const c = canvas()
    if (!c || next < 0 || next >= h.stack.length) return
    stopEditing()
    selected.current = null
    h.index = next
    c.innerHTML = h.stack[next]
    checkDirty()
    refresh()
  }

  // Các trình xử lý gắn vào khung xem trước luôn gọi tới bản mới nhất.
  const api = useRef({ select, changed, travel, stopEditing })
  api.current = { select, changed, travel, stopEditing }

  const onLoad = () => {
    const d = doc()
    const c = canvas()
    if (!d || !c) return
    selected.current = null
    host.current = null
    setEditing(false)
    history.current = { stack: [snapshot(c)], index: 0 }
    if (!forceDirty.current) saved.current = keyOf(content())
    checkDirty()

    attachFrameEvents(d, c, { api, host, timer, setEditing, setDirty, refresh })
    refresh()
  }

  // Khung có thể tải xong trước khi React gắn sự kiện onLoad.
  const wired = useRef<Document | null>(null)
  const wire = () => {
    const d = doc()
    if (!d || wired.current === d || d.readyState === 'loading' || !getCanvas(d)) return
    wired.current = d
    onLoad()
  }
  useEffect(() => {
    const poll = setInterval(wire, 150)
    return () => clearInterval(poll)
  })

  useEffect(() => {
    const node = stageRef.current
    if (!node) return
    const watcher = new ResizeObserver(() => setSize({ width: node.clientWidth, height: node.clientHeight }))
    watcher.observe(node)
    return () => watcher.disconnect()
  }, [])
  useEffect(() => {
    checkDirty()
  }, [title, description, checkDirty])
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  // Mở bằng điện thoại thì xem trước kiểu điện thoại cho dễ bấm.
  useEffect(() => {
    if (window.innerWidth < 700) setDevice('mobile')
  }, [])
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  const frameWidth = device === 'desktop' ? DESKTOP : MOBILE
  const scale = Math.min(1, size.width / frameWidth)
  const frameLeft = Math.max(0, (size.width - frameWidth * scale) / 2)

  const c = canvas()
  const sel = selected.current && c?.contains(selected.current) ? selected.current : null
  const blocks = c ? topBlocks(c) : []
  const activeBlock = sel && c ? blockOf(c, sel) : null
  const activeRect = activeBlock?.getBoundingClientRect()
  const isBlock = Boolean(sel && sel === activeBlock)

  // ---------- Thao tác ----------
  const reveal = (el: HTMLElement) => {
    el.scrollIntoView({ block: 'center', behavior: 'instant' })
    refresh()
  }
  const step = (el: HTMLElement, direction: -1 | 1) => {
    const root = canvas()!
    if (topBlocks(root).includes(el)) stepBlock(root, el, direction)
    else {
      const other = direction < 0 ? el.previousElementSibling : el.nextElementSibling
      if (!other) return
      if (direction < 0) other.before(el)
      else other.after(el)
    }
    changed()
    reveal(el)
  }
  const copy = (el: HTMLElement) => {
    stopEditing()
    const next = duplicate(el)
    select(next)
    changed()
    reveal(next)
  }
  const remove = (el: HTMLElement) => {
    const block = blocks.includes(el)
    if (block && !window.confirm(`Xóa khối “${blockLabel(el)}”? Có thể bấm Hoàn tác để lấy lại.`)) return
    stopEditing()
    select(null)
    el.remove()
    changed()
  }
  const hide = (el: HTMLElement) => {
    toggleHidden(el)
    changed()
  }

  const format = (apply: (target: HTMLElement) => boolean) => {
    const target = host.current
    if (!target) return window.alert('Hãy bấm vào một đoạn chữ trên trang trước.')
    if (!apply(target)) window.alert('Hãy bôi đen đoạn chữ cần định dạng trước.')
    changed()
  }
  const command = (cmd: string, arg?: string) => {
    if (!host.current) return
    doc()!.execCommand(cmd, false, arg)
    changed()
  }
  const addLink = () => {
    const url = window.prompt('Nhập đường dẫn (https://… hoặc /duong-dan):', 'https://')?.trim()
    if (url && HREF.test(url)) command('createLink', url)
  }

  const setImage = (img: HTMLImageElement, item: MediaItem) => {
    const old = img.getAttribute('src')
    img.setAttribute('src', item.url)
    img.removeAttribute('srcset')
    img.removeAttribute('sizes')
    if (item.alt && !img.getAttribute('alt')) img.setAttribute('alt', item.alt)
    const wrap = img.closest('[data-hero-src]')
    if (wrap && wrap.getAttribute('data-hero-src') === old) wrap.setAttribute('data-hero-src', item.url)
    setDialog(null)
    changed()
  }

  // ---------- Thêm khối ----------
  const place = (html: string) => {
    const root = canvas()!
    const block = insertBlock(root, html, activeBlock)
    setDialog(null)
    select(block)
    changed()
    reveal(block)
    return block
  }
  const addSnippet = async (html: string) => {
    const res = await snippetAction(html)
    if (!res.ok) return setMessage({ error: res.error })
    place(res.html)
  }
  const submitBlock = async (state: Extract<Dialog, { type: 'block' }>) => {
    setDialog({ ...state, busy: true, error: undefined })
    const res = await previewBlockAction(state.block)
    if (!res.ok) return setDialog({ ...state, busy: false, error: res.error })
    const d = doc()!
    const wrapper = d.createElement('div')
    wrapper.setAttribute('data-sx-block', res.data)
    wrapper.setAttribute('data-sx-lock', '')
    if (state.block.hidden) wrapper.setAttribute('data-sx-hidden', '')
    wrapper.innerHTML = res.html
    if (state.target) {
      state.target.replaceWith(wrapper)
      setDialog(null)
      select(wrapper)
      changed()
      reveal(wrapper)
    } else place(wrapper.outerHTML)
  }

  // ---------- Lưu ----------
  const run = async (name: string, work: () => Promise<void>) => {
    stopEditing()
    setBusy(name)
    setMessage({})
    try {
      await work()
    } catch {
      setMessage({ error: 'Không kết nối được máy chủ. Nội dung của bạn vẫn còn trên màn hình, hãy thử lại.' })
    } finally {
      setBusy('')
    }
  }
  const markSaved = (data: PageContent) => {
    saved.current = keyOf(data)
    forceDirty.current = false
    setDirty(false)
  }
  const saveDraft = () =>
    run('draft', async () => {
      const data = content()
      const res = await saveDraftAction(page.id, data)
      if (!res.ok) return setMessage({ error: res.error })
      markSaved(data)
      setHasDraft(true)
      setMessage({ ok: 'Đã lưu bản nháp. Khách chưa thấy thay đổi này.' })
    })
  const publish = () =>
    run('publish', async () => {
      if (!window.confirm('Xuất bản trang này? Khách sẽ thấy thay đổi ngay.')) return
      const data = content()
      let res = await publishPageAction(page.id, data, page.hash)
      if (!res.ok && res.conflict && window.confirm(`${res.error}\n\nBấm OK để GHI ĐÈ bằng nội dung đang sửa, hoặc Cancel để dừng lại.`))
        res = await publishPageAction(page.id, data, page.hash, true)
      if (!res.ok) return setMessage({ error: res.error })
      const hash = res.hash
      setPage((p) => ({ ...p, hash }))
      markSaved(data)
      setHasDraft(false)
      setMessage({ ok: 'Đã xuất bản. Website đã cập nhật.' })
    })
  const load = (next: EditorData | (EditorData & { forced: true })) => {
    wired.current = null
    forceDirty.current = 'forced' in next
    meta.current = { title: next.title, description: next.description }
    marks.current = next.marks
    setPage(next)
    setTitle(next.title)
    setDescription(next.description)
    selected.current = null
    host.current = null
    setEditing(false)
    setFrameKey((k) => k + 1)
  }
  const discard = () =>
    run('discard', async () => {
      if (!window.confirm('Bỏ bản nháp và mọi thay đổi chưa xuất bản?')) return
      const removed = await discardDraftAction(page.id)
      if (!removed.ok) return setMessage({ error: removed.error })
      const res = await openEditorAction(page.id, 'published')
      if (!res.ok) return setMessage({ error: res.error })
      load(res.data)
      setHasDraft(false)
      setMessage({ ok: 'Đã quay về bản đang hiển thị trên web.' })
    })
  const openHistory = async () => {
    setDialog({ type: 'history', versions: null })
    const res = await listVersionsAction(page.id)
    if (!res.ok) {
      setDialog(null)
      return setMessage({ error: res.error })
    }
    setDialog({ type: 'history', versions: res.versions })
  }
  const restore = (versionId: string) =>
    run('restore', async () => {
      if (dirty && !window.confirm('Thay đổi chưa lưu sẽ mất. Vẫn mở phiên bản cũ?')) return
      const found = await versionContentAction(page.id, versionId)
      if (!found.ok) return setMessage({ error: found.error })
      const frame = await frameAction(page.id, found.content)
      if (!frame.ok) return setMessage({ error: frame.error })
      setDialog(null)
      load({ ...page, ...found.content, frame: frame.frame, marks: frame.marks, forced: true } as EditorData & { forced: true })
      setMessage({ ok: 'Đang xem phiên bản cũ. Bấm “Xuất bản” để dùng lại phiên bản này.' })
    })
  const leave = (e: React.MouseEvent) => {
    if (dirty && !window.confirm('Có thay đổi chưa lưu. Rời khỏi trang sửa?')) e.preventDefault()
  }

  /** Chọn một khối và cuộn tới đó. */
  const focusBlock = (block: HTMLElement) => {
    select(block)
    reveal(block)
  }
  const moved = (block: HTMLElement) => {
    changed()
    reveal(block)
  }
  const dragBlock = blockDragHandler({
    canvas,
    frame: () => frameRef.current,
    block: activeBlock,
    scale,
    frameWidth,
    onStart: stopEditing,
    onMoved: moved,
  })

  return (
    <div className="fixed inset-0 z-99990 flex flex-col bg-gray-100 dark:bg-gray-950" data-visual-editor>
      <datalist id="editor-links">
        {links.map((l) => (
          <option key={l.href} value={l.href}>
            {l.label}
          </option>
        ))}
      </datalist>
      <datalist id="home-links">
        {links.map((l) => (
          <option key={l.href} value={l.href}>
            {l.label}
          </option>
        ))}
      </datalist>

      <EditorHeader
        title={title}
        path={page.path}
        dirty={dirty}
        hasDraft={hasDraft}
        busy={busy}
        device={device}
        onDevice={setDevice}
        canUndo={history.current.index > 0}
        canRedo={history.current.index < history.current.stack.length - 1}
        onTravel={travel}
        onHistory={openHistory}
        onDiscard={discard}
        onSaveDraft={saveDraft}
        onPublish={publish}
        onLeave={leave}
      />

      <div aria-live="polite">
        {message.error && (
          <p role="alert" className="bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-500/15 dark:text-red-300">
            {message.error}
          </p>
        )}
        {message.ok && (
          <p role="status" className="bg-green-50 px-4 py-2 text-sm text-green-700 dark:bg-green-500/15 dark:text-green-400">
            {message.ok}
          </p>
        )}
      </div>

      <TextToolbar editing={editing} command={command} addLink={addLink} format={format} />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div ref={stageRef} className="relative min-h-[45vh] flex-1 overflow-hidden">
          <iframe
            key={frameKey}
            ref={frameRef}
            title="Bản xem trước"
            srcDoc={page.frame}
            onLoad={wire}
            className="absolute top-0 border-0 bg-white shadow-lg"
            style={{
              left: frameLeft,
              width: frameWidth,
              height: size.height / scale,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          />
          {activeBlock && activeRect && activeRect.bottom > 0 && activeRect.top * scale < size.height && (
            <BlockToolbar
              block={activeBlock}
              blocks={blocks}
              isBlock={isBlock}
              position={{ top: Math.min(Math.max(activeRect.top * scale + 6, 6), size.height - 48), left: frameLeft + 8 }}
              onDrag={dragBlock}
              step={step}
              copy={copy}
              hide={hide}
              remove={remove}
              select={select}
            />
          )}
        </div>

        <aside className="max-h-[40vh] w-full shrink-0 overflow-y-auto border-t border-gray-200 bg-white lg:max-h-none lg:w-80 lg:border-s lg:border-t-0 dark:border-gray-800 dark:bg-gray-900">
          {sel && c ? (
            <Inspector
              canvas={c}
              sel={sel}
              isBlock={isBlock}
              editing={editing}
              select={select}
              step={step}
              copy={copy}
              hide={hide}
              remove={remove}
              changed={changed}
              onError={(error) => setMessage({ error })}
              onEditBlock={(block, target) => setDialog({ type: 'block', block, target })}
              onChangeImage={(target) => setDialog({ type: 'image', target })}
            />
          ) : (
            <p className="border-b border-gray-200 p-4 text-sm text-gray-500 dark:border-gray-800">
              Bấm vào chữ trên trang để gõ sửa. Bấm vào ảnh hoặc nút để đổi ảnh, đổi đường dẫn.
            </p>
          )}
          <BlockList
            blocks={blocks}
            activeBlock={activeBlock}
            onAdd={() => setDialog({ type: 'add' })}
            onMoved={moved}
            onSelect={focusBlock}
            step={step}
          />
          <details className="border-t border-gray-200 p-4 dark:border-gray-800">
            <summary className="cursor-pointer text-sm font-semibold text-gray-800 dark:text-white/90">Thông tin trang (SEO)</summary>
            <label className="mt-3 block">
              <span className={label}>Tiêu đề trang</span>
              <input
                className={input}
                value={title}
                maxLength={200}
                onChange={(e) => setTitle(e.target.value)}
                aria-label="Tiêu đề trang"
              />
            </label>
            <label className="mt-3 block">
              <span className={label}>Mô tả cho Google</span>
              <textarea
                className={textarea}
                rows={4}
                value={description}
                maxLength={500}
                onChange={(e) => setDescription(e.target.value)}
                aria-label="Mô tả cho Google"
              />
            </label>
          </details>
          <div className="space-y-2 border-t border-gray-200 p-4 text-sm dark:border-gray-800">
            <a className="block text-brand-500 underline" href={page.path} target="_blank" rel="noreferrer">
              Xem trang đang chạy trên web
            </a>
            <Link className="block text-gray-500 underline" href={`/admin/trang/${page.id}?che_do=ma`} onClick={leave}>
              Sửa bằng mã HTML (nâng cao)
            </Link>
          </div>
        </aside>
      </div>

      <EditorDialogs
        dialog={dialog}
        setDialog={setDialog}
        activeBlock={activeBlock}
        categories={categories}
        names={names}
        place={place}
        addSnippet={addSnippet}
        submitBlock={submitBlock}
        restore={restore}
        setImage={setImage}
      />
    </div>
  )
}
