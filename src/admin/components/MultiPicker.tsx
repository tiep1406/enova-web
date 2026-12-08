'use client'
import { useState } from 'react'
import type { Option } from '@/admin/resources'
import { checkbox, cx, input } from './ui'

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')

/** Chọn nhiều mục, có ô tìm kiếm. Mọi ô đã đánh dấu đều được gửi đi, kể cả khi đang bị lọc ẩn. */
export function MultiPicker({
  name,
  options,
  value,
  onChange,
}: {
  name: string
  options: Option[]
  value: string[]
  onChange: () => void
}) {
  const [selected, setSelected] = useState(() => new Set(value))
  const [query, setQuery] = useState('')
  const q = plain(query.trim())
  const toggle = (v: string) => {
    const next = new Set(selected)
    if (!next.delete(v)) next.add(v)
    setSelected(next)
    onChange()
  }
  const chosen = options.filter((o) => selected.has(o.value))

  return (
    <div>
      <input type="hidden" name={`__has_${name}`} value="1" />
      {chosen.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {chosen.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => toggle(o.value)}
              aria-label={`Bỏ ${o.label}`}
              className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"
            >
              {o.label} ×
            </button>
          ))}
        </div>
      )}
      <input
        className={input}
        value={query}
        placeholder="Tìm danh mục…"
        aria-label="Tìm danh mục"
        onInput={(e) => e.stopPropagation()}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
      />
      <div className="mt-2 grid max-h-56 gap-1 overflow-y-auto rounded-xl border border-gray-200 p-3 sm:grid-cols-2 dark:border-gray-800">
        {options.map((o) => (
          <label
            key={o.value}
            className={cx(
              'flex cursor-pointer items-center gap-2 py-1 text-sm text-gray-700 dark:text-gray-300',
              q && !plain(o.label).includes(q) && 'hidden',
            )}
          >
            <input
              type="checkbox"
              name={name}
              value={o.value}
              className={checkbox}
              checked={selected.has(o.value)}
              onChange={() => toggle(o.value)}
            />{' '}
            {o.label}
          </label>
        ))}
        {!options.length && <p className="text-sm text-gray-400">Chưa có danh mục nào.</p>}
      </div>
    </div>
  )
}
