'use client'
/** Ô nhập của màn bảng giá và cách định dạng số. */
import { useState } from 'react'

import { cx } from '@/admin/components/ui'
import { readCell } from '@/modules/calculator/settings'

export const show = (n: number, digits = 6) => (Number.isFinite(n) ? n.toLocaleString('vi-VN', { maximumFractionDigits: digits }) : '')
export const money = (n: number) => Math.round(n).toLocaleString('vi-VN') + ' đ'
export const cellClass =
  'h-10 w-full min-w-0 rounded-lg border bg-white px-2.5 text-sm text-gray-800 outline-hidden focus:border-brand-300 focus:ring-3 focus:ring-brand-500/20 dark:bg-gray-900 dark:text-white/90'

/** Ô số giống Excel: gõ số, công thức (=…), hoặc phép tính trên số đang có (*1,1  +50000  +5%). */
export function NumberCell({
  value,
  original,
  onChange,
  name,
  percent,
  className,
}: {
  value: number
  original?: number
  onChange: (v: number) => void
  name: string
  percent?: boolean
  className?: string
}) {
  const factor = percent ? 100 : 1
  const text = show(Math.round(value * factor * 1e6) / 1e6)
  const [draft, setDraft] = useState<string | null>(null)
  const [bad, setBad] = useState(false)
  const changed = original !== undefined && original !== value
  const commit = () => {
    if (draft === null) return
    if (draft.trim() === text) return setDraft(null)
    const next = readCell(draft, Math.round(value * factor * 1e6) / 1e6)
    if (!Number.isFinite(next)) return setBad(true)
    setBad(false)
    setDraft(null)
    onChange(Math.round((next / factor) * 1e9) / 1e9)
  }
  return (
    <span className={cx('block', className)}>
      <span className="relative block">
        <input
          className={cx(
            cellClass,
            'text-end tabular-nums',
            percent && 'pe-7',
            bad ? 'border-red-400' : changed ? 'border-amber-400 bg-amber-50 dark:bg-amber-500/10' : 'border-gray-300 dark:border-gray-700',
          )}
          inputMode="text"
          aria-label={name}
          aria-invalid={bad}
          value={draft ?? text}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            setDraft(e.target.value)
            setBad(false)
          }}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commit()
              e.currentTarget.blur()
            }
            if (e.key === 'Escape') {
              setDraft(null)
              setBad(false)
            }
          }}
        />
        {percent && <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-sm text-gray-400">%</span>}
      </span>
      {bad && <span className="mt-1 block text-xs text-red-600">Không đọc được. Ví dụ đúng: 1250000 hoặc =1200000*1,05</span>}
      {changed && !bad && (
        <span className="mt-0.5 block text-end text-xs text-amber-700 dark:text-amber-400">
          cũ: {show(Math.round(original * factor * 1e6) / 1e6)}
          {percent ? '%' : ''}
        </span>
      )}
    </span>
  )
}

export const TextCell = ({ value, onChange, name }: { value: string; onChange: (v: string) => void; name: string }) => (
  <input
    className={cx(cellClass, 'border-gray-300 dark:border-gray-700')}
    value={value}
    aria-label={name}
    onChange={(e) => onChange(e.target.value)}
  />
)
