'use client'
// Hàng nút phông, cỡ chữ, màu chữ, tô nền và căn lề của trình soạn thảo.
import { useState } from 'react'
import { FONTS, FONT_SIZES } from '@/shared/html/rich-style'
import type { InlineProp } from './textFormat'

type Props = {
  onInline: (prop: InlineProp, value: string) => void
  onAlign: (align: 'left' | 'center' | 'right' | 'justify') => void
}

const SWATCHES = [
  '#1e293b',
  '#000000',
  '#64748b',
  '#ffffff',
  '#c62828',
  '#e65100',
  '#f3bf53',
  '#0f7a58',
  '#04281e',
  '#1565c0',
  '#6a1b9a',
  '#fff3b0',
  '#d7f5e6',
  '#dbeafe',
]

const selectClass =
  'h-9 rounded-md border border-gray-300 bg-white px-2 pe-7 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
const toolClass = 'rounded-md px-2.5 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5'

function ColorMenu({ label, prop, bar, onInline }: { label: string; prop: InlineProp; bar: string; onInline: Props['onInline'] }) {
  const [open, setOpen] = useState(false)
  const [custom, setCustom] = useState('#0f7a58')
  const pick = (value: string) => {
    setOpen(false)
    onInline(prop, value)
  }
  return (
    <div className="relative">
      <button
        type="button"
        className={toolClass}
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
      >
        {label}
        <span className="mt-0.5 block h-1 rounded-sm" style={{ background: bar }} />
      </button>
      {open && (
        <div className="absolute top-full left-0 z-20 mt-1 w-56 rounded-xl border border-gray-200 bg-white p-3 shadow-lg dark:border-gray-700 dark:bg-gray-900">
          <div className="grid grid-cols-7 gap-1.5">
            {SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`${label} ${c}`}
                title={c}
                className="size-6 rounded-md border border-gray-300"
                style={{ background: c }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(c)}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <input
              type="color"
              value={custom}
              onInput={(e) => e.stopPropagation()}
              onChange={(e) => setCustom(e.target.value)}
              className="h-9 w-12 cursor-pointer"
              aria-label={`${label}: màu tùy chọn`}
            />
            <button
              type="button"
              className={`${toolClass} border border-gray-300 dark:border-gray-700`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(custom)}
            >
              Dùng màu này
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function FormatBar({ onInline, onAlign }: Props) {
  const choose = (prop: InlineProp) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    e.target.value = ''
    if (value) onInline(prop, value)
  }
  return (
    <div className="flex w-full flex-wrap items-center gap-1 border-t border-gray-200 pt-2 dark:border-gray-800">
      <select
        className={selectClass}
        defaultValue=""
        aria-label="Phông chữ"
        onInput={(e) => e.stopPropagation()}
        onChange={choose('font-family')}
      >
        <option value="">Phông chữ</option>
        {FONTS.map((f) => (
          <option key={f.key} value={f.stack}>
            {f.label}
          </option>
        ))}
      </select>
      <select
        className={selectClass}
        defaultValue=""
        aria-label="Cỡ chữ"
        onInput={(e) => e.stopPropagation()}
        onChange={choose('font-size')}
      >
        <option value="">Cỡ chữ</option>
        {FONT_SIZES.map((s) => (
          <option key={s} value={`${s}px`}>
            {s}
          </option>
        ))}
      </select>
      <ColorMenu label="Màu chữ" prop="color" bar="#c62828" onInline={onInline} />
      <ColorMenu label="Tô nền" prop="background-color" bar="#fff3b0" onInline={onInline} />
      {(
        [
          ['left', 'Trái'],
          ['center', 'Giữa'],
          ['right', 'Phải'],
          ['justify', 'Đều'],
        ] as const
      ).map(([value, text]) => (
        <button
          key={value}
          type="button"
          title={`Căn ${text.toLowerCase()}`}
          className={toolClass}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onAlign(value)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}
