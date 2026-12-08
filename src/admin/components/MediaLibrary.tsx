'use client'
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react'
import { deleteMediaAction, listMediaAction, updateMediaAction, uploadAction } from '@/modules/media/actions'
import type { MediaItem } from '@/modules/media/media.types'
import { Icon } from './icons'
import { btn, card, cx, input } from './ui'

export function MediaLibrary() {
  const [items, setItems] = useState<MediaItem[]>([])
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [version, setVersion] = useState(0)
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const [notice, setNotice] = useState<{ ok?: string; error?: string }>({})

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
  }, [query, page, version])

  const reload = () => {
    setPage(1)
    setVersion((v) => v + 1)
  }

  const upload = async (files: FileList | null) => {
    if (!files?.length || busy) return
    setBusy(true)
    setNotice({})
    const form = new FormData()
    Array.from(files).forEach((f) => form.append('files', f))
    try {
      const res = await uploadAction(form)
      setNotice(res.error ? { error: res.error } : { ok: `Đã tải lên ${res.items?.length} ảnh.` })
    } catch {
      setNotice({ error: 'Tải ảnh thất bại. Tổng dung lượng mỗi lần tối đa 16MB.' })
    }
    setBusy(false)
    reload()
  }

  const remove = async (m: MediaItem) => {
    if (!window.confirm(`Xóa ảnh "${m.filename}"? Nếu ảnh được chèn trong nội dung bài viết, chỗ đó sẽ bị lỗi ảnh.`)) return
    const res = await deleteMediaAction(m.id)
    setNotice(res)
    if (res.ok) setItems((old) => old.filter((i) => i.id !== m.id))
  }

  return (
    <>
      <label
        className={cx(
          'mb-6 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center transition',
          drag ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' : 'border-gray-300 bg-white dark:border-gray-700 dark:bg-white/3',
        )}
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDrag(false)
          upload(e.dataTransfer.files)
        }}
      >
        <Icon name="image" className="size-8 text-brand-500" />
        <span className="text-sm font-medium text-gray-800 dark:text-white/90">
          {busy ? 'Đang tải lên…' : 'Kéo thả ảnh vào đây hoặc bấm để chọn'}
        </span>
        <span className="text-xs text-gray-500">JPG, PNG, WebP, GIF, AVIF — tối đa 15MB mỗi lần</span>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            upload(e.target.files)
            e.target.value = ''
          }}
        />
      </label>

      <div className="mb-4" aria-live="polite">
        {notice.error && (
          <p role="alert" className="text-sm text-red-600">
            {notice.error}
          </p>
        )}
        {notice.ok && (
          <p role="status" className="text-sm text-green-600">
            {notice.ok}
          </p>
        )}
      </div>
      <input
        className={cx(input, 'mb-5 max-w-sm')}
        placeholder="Tìm theo tên hoặc mô tả…"
        aria-label="Tìm ảnh"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setPage(1)
        }}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {items.map((m) => (
          <figure key={m.id} className={cx(card, 'overflow-hidden')}>
            <a href={m.url} target="_blank" rel="noreferrer">
              <img src={m.thumb} alt={m.alt} className="aspect-4/3 w-full bg-gray-100 object-cover dark:bg-gray-800" loading="lazy" />
            </a>
            <figcaption className="space-y-2 p-3">
              <p className="truncate text-xs text-gray-500" title={m.filename}>
                {m.filename}
              </p>
              <input
                className={cx(input, 'h-9 px-3 text-xs')}
                defaultValue={m.alt}
                aria-label={`Mô tả ảnh ${m.filename}`}
                placeholder="Mô tả ảnh (alt)"
                onBlur={async (e) => {
                  if (e.target.value !== m.alt) {
                    const value = e.target.value
                    setNotice(await updateMediaAction(m.id, value))
                    m.alt = value
                  }
                }}
              />
              <button type="button" className={cx(btn.danger, 'w-full py-1.5')} onClick={() => remove(m)}>
                <Icon name="trash" className="size-4" /> Xóa
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
      {hasMore && (
        <div className="mt-6 text-center">
          <button type="button" className={btn.outline} onClick={() => setPage((p) => p + 1)}>
            Xem thêm
          </button>
        </div>
      )}
    </>
  )
}
