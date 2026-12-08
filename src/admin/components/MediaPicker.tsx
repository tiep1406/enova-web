'use client'
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react'
import { listMediaAction, uploadAction } from '@/modules/media/actions'
import type { MediaItem } from '@/modules/media/media.types'
import { Icon } from './icons'
import { btn, input } from './ui'

type Props = {
  onPick: (m: MediaItem) => void
  onClose: () => void
  /** Cho chọn nhiều ảnh một lần. */
  onPickMany?: (items: MediaItem[]) => void
  /** Ảnh đã có trong mục đang sửa. */
  used?: number[]
}

export function MediaPicker({ onPick, onClose, onPickMany, used = [] }: Props) {
  const [chosen, setChosen] = useState<MediaItem[]>([])
  const toggle = (m: MediaItem) => setChosen((old) => (old.some((x) => x.id === m.id) ? old.filter((x) => x.id !== m.id) : [...old, m]))
  const [items, setItems] = useState<MediaItem[]>([])
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    const timer = setTimeout(async () => {
      const res = await listMediaAction(query, page)
      if (!live) return
      setItems((old) => (page === 1 ? res.items : [...old, ...res.items]))
      setHasMore(res.hasMore)
    }, 250)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [query, page])

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])

  const upload = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    setError('')
    try {
      // Gửi từng ảnh một để nhiều ảnh lớn không vượt giới hạn mỗi lần gửi.
      const done: MediaItem[] = []
      let failed = ''
      for (const file of Array.from(files)) {
        const form = new FormData()
        form.append('files', file)
        const res = await uploadAction(form)
        if (res.error) failed = `${file.name}: ${res.error}`
        done.push(...(res.items || []))
      }
      if (failed) {
        // Giữ hộp thoại để người dùng thấy lỗi; ảnh tải được thì đánh dấu sẵn.
        setError(failed)
        setItems((old) => [...done, ...old])
        if (onPickMany) setChosen((old) => [...old, ...done])
      } else if (onPickMany && done.length) onPickMany([...chosen, ...done])
      else if (done[0]) onPick(done[0])
    } catch {
      setError('Tải ảnh thất bại. Ảnh tối đa 15MB.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-99999 flex items-center justify-center bg-gray-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Chọn ảnh"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex max-h-[85dvh] w-full max-w-4xl flex-col rounded-2xl bg-white p-5 shadow-theme-xl dark:bg-gray-900">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <input
            className={`${input} max-w-xs`}
            placeholder="Tìm ảnh…"
            aria-label="Tìm ảnh"
            value={query}
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(1)
            }}
            autoFocus
          />
          <label className={`${btn.primary} cursor-pointer`}>
            <Icon name="plus" /> {busy ? 'Đang tải…' : 'Tải ảnh mới'}
            <input
              type="file"
              multiple={Boolean(onPickMany)}
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              className="sr-only"
              disabled={busy}
              onChange={(e) => upload(e.target.files)}
            />
          </label>
          <button type="button" className={`${btn.outline} ml-auto`} onClick={onClose} aria-label="Đóng">
            <Icon name="close" />
          </button>
        </div>
        {error && (
          <p role="alert" className="mb-3 text-sm text-red-600">
            {error}
          </p>
        )}
        <div className="grid min-h-0 auto-rows-max grid-cols-2 content-start gap-3 overflow-y-auto p-1 sm:grid-cols-3 md:grid-cols-4">
          {items.map((m) => {
            const order = chosen.findIndex((x) => x.id === m.id) + 1
            const already = Boolean(onPickMany) && used.includes(m.id)
            return (
              <button
                key={m.id}
                type="button"
                disabled={already}
                aria-pressed={onPickMany ? order > 0 : undefined}
                className={`group relative overflow-hidden rounded-xl border text-left hover:border-brand-500 focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-45 ${order ? 'border-brand-500 ring-3 ring-brand-500/30' : 'border-gray-200 dark:border-gray-800'}`}
                onClick={() => (onPickMany ? toggle(m) : onPick(m))}
              >
                <img src={m.thumb} alt={m.alt} className="aspect-4/3 w-full object-cover" loading="lazy" />
                {order > 0 && (
                  <span className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">
                    {order}
                  </span>
                )}
                {already && <span className="absolute top-2 left-2 rounded-full bg-gray-900/70 px-2 py-0.5 text-xs text-white">Đã có</span>}
                <span className="block truncate px-2 py-1.5 text-xs text-gray-500">{m.filename}</span>
              </button>
            )
          })}
        </div>
        {items.length === 0 && <p className="py-8 text-center text-sm text-gray-500">Không có ảnh nào.</p>}
        {hasMore && (
          <button type="button" className={`${btn.outline} mt-4 self-center`} onClick={() => setPage((p) => p + 1)}>
            Xem thêm
          </button>
        )}
        {onPickMany && (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 pt-4 dark:border-white/10">
            <p className="me-auto text-sm text-gray-500">Bấm vào các ảnh cần thêm. Số trên ảnh là thứ tự thêm.</p>
            <button type="button" className={btn.primary} disabled={!chosen.length || busy} onClick={() => onPickMany(chosen)}>
              Thêm {chosen.length || ''} ảnh
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
