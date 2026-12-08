'use client'
/** Thanh công cụ nổi trên khối đang chọn. */
import { Icon } from '@/admin/components/icons'
import { cx } from '@/admin/components/ui'
import { blockLabel } from './canvas'

const toolbarBtn = 'inline-flex size-8 items-center justify-center rounded-md text-sm text-white hover:bg-white/20 disabled:opacity-30'

type Props = {
  block: HTMLElement
  blocks: HTMLElement[]
  isBlock: boolean
  position: { top: number; left: number }
  onDrag: (e: React.PointerEvent<HTMLButtonElement>) => void
  step: (el: HTMLElement, direction: -1 | 1) => void
  copy: (el: HTMLElement) => void
  hide: (el: HTMLElement) => void
  remove: (el: HTMLElement) => void
  select: (el: HTMLElement) => void
}

export function BlockToolbar({
  block: activeBlock,
  blocks,
  isBlock,
  position,
  onDrag: dragBlock,
  step,
  copy,
  hide,
  remove,
  select,
}: Props) {
  return (
    <div data-block-toolbar className="absolute z-10 flex items-center gap-0.5 rounded-lg bg-sky-600 p-1 shadow-lg" style={position}>
      <button
        type="button"
        className={cx(toolbarBtn, 'cursor-grab touch-none active:cursor-grabbing')}
        onPointerDown={dragBlock}
        title="Giữ và kéo để đổi vị trí khối"
        aria-label="Kéo khối"
      >
        ⠿
      </button>
      <span className="max-w-40 truncate px-1 text-xs font-medium text-white">{blockLabel(activeBlock)}</span>
      <button
        type="button"
        className={toolbarBtn}
        disabled={blocks.indexOf(activeBlock) === 0}
        onClick={() => step(activeBlock, -1)}
        title="Đưa khối lên"
        aria-label="Đưa khối lên"
      >
        ↑
      </button>
      <button
        type="button"
        className={toolbarBtn}
        disabled={blocks.indexOf(activeBlock) === blocks.length - 1}
        onClick={() => step(activeBlock, 1)}
        title="Đưa khối xuống"
        aria-label="Đưa khối xuống"
      >
        ↓
      </button>
      <button type="button" className={toolbarBtn} onClick={() => copy(activeBlock)} title="Nhân bản khối" aria-label="Nhân bản khối">
        ⧉
      </button>
      <button
        type="button"
        className={toolbarBtn}
        onClick={() => hide(activeBlock)}
        title={activeBlock.hasAttribute('data-sx-hidden') ? 'Hiện lại khối' : 'Ẩn khối'}
        aria-label="Ẩn hoặc hiện khối"
      >
        <Icon name="eye" className="size-4" />
      </button>
      <button type="button" className={toolbarBtn} onClick={() => remove(activeBlock)} title="Xóa khối" aria-label="Xóa khối">
        <Icon name="trash" className="size-4" />
      </button>
      {!isBlock && (
        <button type="button" className="ms-1 rounded-md bg-white/15 px-2 py-1.5 text-xs text-white" onClick={() => select(activeBlock)}>
          Chọn cả khối
        </button>
      )}
    </div>
  )
}
