'use client'
/** Danh sách khối của trang: chọn, kéo thả và đổi thứ tự. */
import { useRef } from 'react'

import { Icon } from '@/admin/components/icons'
import { btn, cx } from '@/admin/components/ui'
import { blockLabel, moveBlock } from './canvas'

type Props = {
  blocks: HTMLElement[]
  activeBlock: HTMLElement | null
  onAdd: () => void
  onMoved: (block: HTMLElement) => void
  onSelect: (block: HTMLElement) => void
  step: (el: HTMLElement, direction: -1 | 1) => void
}

export function BlockList({ blocks, activeBlock, onAdd, onMoved, onSelect, step }: Props) {
  const dragFrom = useRef<number | null>(null)
  return (
    <section className="p-4">
      <button type="button" className={cx(btn.primary, 'w-full')} onClick={onAdd}>
        <Icon name="plus" /> Thêm khối
      </button>
      <p className="mt-4 mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">Các khối trên trang ({blocks.length})</p>
      <ol className="space-y-1.5" data-block-list>
        {blocks.map((block, i) => (
          <li
            key={i}
            draggable
            onDragStart={() => (dragFrom.current = i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const from = dragFrom.current
              if (from === null || from === i) return
              const moving = blocks[from]
              if (moveBlock(moving, block, from < i)) onMoved(moving)
              dragFrom.current = null
            }}
            className={cx(
              'flex cursor-grab items-center gap-2 rounded-lg border px-2 py-2 text-sm',
              block === activeBlock ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/10' : 'border-gray-200 dark:border-gray-800',
              block.hasAttribute('data-sx-hidden') && 'opacity-50',
            )}
          >
            <span aria-hidden="true" className="text-gray-400">
              ⠿
            </span>
            <button
              type="button"
              className="min-w-0 flex-1 truncate text-start text-gray-700 dark:text-gray-300"
              onClick={() => onSelect(block)}
            >
              {blockLabel(block)}
            </button>
            <button
              type="button"
              className="px-1 text-gray-500 disabled:opacity-30"
              disabled={i === 0}
              onClick={() => step(block, -1)}
              aria-label={`Khối ${i + 1}: đưa lên`}
            >
              ↑
            </button>
            <button
              type="button"
              className="px-1 text-gray-500 disabled:opacity-30"
              disabled={i === blocks.length - 1}
              onClick={() => step(block, 1)}
              aria-label={`Khối ${i + 1}: đưa xuống`}
            >
              ↓
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
