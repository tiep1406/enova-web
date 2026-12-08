'use client'
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react'
import { MediaPicker } from './MediaPicker'
import { Icon } from './icons'
import { btn, label } from './ui'

/** Ô chọn ảnh lưu theo đường dẫn (dùng cho khối trang chủ và logo). */
export function ImageInput({
  title,
  value,
  onChange,
  clearable,
  fallback,
  hint,
}: {
  title: string
  value: string
  onChange: (url: string) => void
  clearable?: boolean
  fallback?: string
  hint?: string
}) {
  const [open, setOpen] = useState(false)
  const shown = value || fallback
  return (
    <div>
      <span className={label}>{title}</span>
      <div className="rounded-xl border border-dashed border-gray-300 p-3 dark:border-gray-700">
        {shown ? (
          <img src={shown} alt="" className="mb-3 max-h-36 w-full rounded-lg object-contain" />
        ) : (
          <p className="py-5 text-center text-sm text-gray-400">Chưa chọn ảnh</p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn.outline} onClick={() => setOpen(true)} aria-label={`${title}: chọn ảnh`}>
            <Icon name="image" /> {value ? 'Đổi ảnh' : 'Chọn ảnh'}
          </button>
          {clearable && value && (
            <button type="button" className={btn.outline} onClick={() => onChange('')}>
              Bỏ ảnh
            </button>
          )}
        </div>
      </div>
      {hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>}
      {open && (
        <MediaPicker
          onClose={() => setOpen(false)}
          onPick={(m) => {
            onChange(m.url)
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}
