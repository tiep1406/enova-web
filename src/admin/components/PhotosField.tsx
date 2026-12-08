'use client'
/* eslint-disable @next/next/no-img-element */
// Toàn bộ ảnh của một mục: ảnh đầu tiên là ảnh đại diện, các ảnh còn lại là bộ ảnh phụ.
import { useRef, useState } from 'react'
import type { MediaItem } from '@/modules/media/media.types'
import type { Field } from '@/admin/resources'
import { MediaPicker } from './MediaPicker'
import { Icon } from './icons'
import { btn, cx, label } from './ui'

const small =
  'inline-flex size-9 items-center justify-center rounded-lg border border-gray-300 text-sm text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5'

/** Bỏ ảnh trùng, giữ lần xuất hiện đầu tiên. */
const unique = (list: MediaItem[]) => [...new Map(list.map((m) => [m.id, m])).values()]

export function PhotosField({
  field,
  main,
  extra,
  onDirty,
}: {
  field: Field
  main: MediaItem | null
  extra: MediaItem[]
  onDirty: () => void
}) {
  const [photos, setPhotos] = useState(() => unique([...(main ? [main] : []), ...extra]))
  const [picking, setPicking] = useState<null | 'add' | number>(null)
  const dragFrom = useRef<number | null>(null)
  const [over, setOver] = useState<number | null>(null)

  const change = (next: MediaItem[]) => {
    setPhotos(unique(next))
    onDirty()
  }
  const move = (from: number, to: number) => {
    if (to < 0 || to >= photos.length || from === to) return
    const next = [...photos]
    next.splice(to, 0, ...next.splice(from, 1))
    change(next)
  }

  return (
    <div data-photos>
      <span className={label}>
        {field.label}
        <span className="text-red-500"> *</span>
      </span>
      {/* Máy chủ nhận ảnh đại diện và bộ ảnh phụ qua hai trường riêng. */}
      <input type="hidden" name={field.primary} value={photos[0]?.id ?? ''} />
      <input type="hidden" name={`__has_${field.name}`} value="1" />
      {photos.slice(1).map((m) => (
        <input key={m.id} type="hidden" name={field.name} value={m.id} />
      ))}

      <div className="rounded-xl border border-dashed border-gray-300 p-3 dark:border-gray-700">
        {photos.length === 0 && <p className="py-6 text-center text-sm text-gray-400">Chưa có ảnh nào. Cần ít nhất một ảnh.</p>}
        <ol className="grid grid-cols-[repeat(auto-fill,minmax(168px,1fr))] gap-3">
          {photos.map((m, i) => {
            const name = `Ảnh ${i + 1}`
            return (
              <li
                key={m.id}
                data-photo={m.id}
                draggable
                onDragStart={() => (dragFrom.current = i)}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOver(i)
                }}
                onDragEnd={() => {
                  dragFrom.current = null
                  setOver(null)
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  if (dragFrom.current !== null) move(dragFrom.current, i)
                  dragFrom.current = null
                  setOver(null)
                }}
                className={cx(
                  'cursor-grab rounded-xl border bg-white p-2 dark:bg-gray-900',
                  i === 0 ? 'border-brand-500' : 'border-gray-200 dark:border-gray-800',
                  over === i && 'ring-3 ring-brand-500/30',
                )}
              >
                <div className="relative">
                  <img src={m.thumb} alt={m.alt} draggable={false} className="aspect-square w-full rounded-lg bg-white object-contain" />
                  <span
                    className={cx(
                      'absolute top-1.5 left-1.5 rounded-full px-2 py-0.5 text-xs font-semibold',
                      i === 0 ? 'bg-brand-500 text-white' : 'bg-gray-900/60 text-white',
                    )}
                  >
                    {i === 0 ? 'Ảnh đại diện' : i + 1}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    className={small}
                    disabled={i === 0}
                    onClick={() => move(i, i - 1)}
                    title="Đưa lên trước"
                    aria-label={`${name}: đưa lên trước`}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className={small}
                    disabled={i === photos.length - 1}
                    onClick={() => move(i, i + 1)}
                    title="Đưa ra sau"
                    aria-label={`${name}: đưa ra sau`}
                  >
                    →
                  </button>
                  <button
                    type="button"
                    className={small}
                    onClick={() => setPicking(i)}
                    title="Thay ảnh này"
                    aria-label={`${name}: thay ảnh`}
                  >
                    <Icon name="image" className="size-4" />
                  </button>
                  <button
                    type="button"
                    className={cx(small, 'text-red-600 dark:text-red-400')}
                    onClick={() => change(photos.filter((_, k) => k !== i))}
                    title="Bỏ ảnh khỏi sản phẩm"
                    aria-label={`${name}: bỏ`}
                  >
                    <Icon name="trash" className="size-4" />
                  </button>
                </div>
                {i > 0 && (
                  <button
                    type="button"
                    className="mt-1.5 w-full rounded-lg py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-500/10"
                    onClick={() => move(i, 0)}
                    aria-label={`${name}: đặt làm ảnh đại diện`}
                  >
                    Đặt làm ảnh đại diện
                  </button>
                )}
              </li>
            )
          })}
        </ol>
        <button type="button" className={cx(btn.outline, photos.length > 0 && 'mt-3')} onClick={() => setPicking('add')}>
          <Icon name="plus" /> Thêm ảnh
        </button>
      </div>
      <p className="mt-1.5 text-xs text-gray-500">
        {photos.length} ảnh. Ảnh đầu tiên là ảnh đại diện. Kéo thả hoặc dùng mũi tên để sắp xếp. “Bỏ ảnh” chỉ gỡ khỏi sản phẩm, ảnh vẫn còn
        trong Thư viện. Bấm “Lưu thay đổi” thì web mới cập nhật.
      </p>

      {picking !== null && (
        <MediaPicker
          onClose={() => setPicking(null)}
          onPick={(m) => {
            if (typeof picking === 'number') {
              // Ảnh chọn đã có ở vị trí khác thì chuyển nó về vị trí này.
              const next = photos.map((x, k) => (k === picking ? m : x.id === m.id ? null : x)).filter(Boolean) as MediaItem[]
              change(next)
            } else change([...photos, m])
            setPicking(null)
          }}
          onPickMany={
            picking === 'add'
              ? (list) => {
                  change([...photos, ...list])
                  setPicking(null)
                }
              : undefined
          }
          used={photos.map((m) => m.id)}
        />
      )}
    </div>
  )
}
