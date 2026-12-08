'use client'
/** Thanh định dạng cho đoạn chữ đang gõ trên bản xem trước. */
import { FormatBar } from '@/admin/components/FormatBar'
import { applyInline } from '@/admin/components/textFormat'

type Props = {
  editing: boolean
  command: (cmd: string) => void
  addLink: () => void
  format: (apply: (target: HTMLElement) => boolean) => void
}

export function TextToolbar({ editing, command, addLink, format }: Props) {
  return (
    <div
      className="flex flex-wrap items-center gap-1 border-b border-gray-200 bg-gray-50 px-3 py-1.5 dark:border-gray-800 dark:bg-gray-900"
      data-textbar
    >
      {(
        [
          ['bold', 'B', 'Đậm'],
          ['italic', 'I', 'Nghiêng'],
          ['underline', 'U', 'Gạch chân'],
          ['removeFormat', 'Xóa định dạng', 'Xóa định dạng'],
        ] as const
      ).map(([cmd, text, name]) => (
        <button
          key={cmd}
          type="button"
          title={name}
          disabled={!editing}
          className="rounded-md px-2.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-40 dark:text-gray-300"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => command(cmd)}
        >
          {text}
        </button>
      ))}
      <button
        type="button"
        disabled={!editing}
        className="rounded-md px-2.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-40 dark:text-gray-300"
        onMouseDown={(e) => e.preventDefault()}
        onClick={addLink}
      >
        Link
      </button>
      <div className="flex-1 [&>div]:!w-auto [&>div]:!border-0 [&>div]:!pt-0">
        <FormatBar
          onInline={(prop, value) => format((target) => applyInline(target, prop, value))}
          onAlign={(align) =>
            format((target) => {
              // Căn lề áp cho đoạn chứa chữ đang sửa.
              let box = target
              while (box.parentElement && box.ownerDocument.defaultView!.getComputedStyle(box).display.startsWith('inline'))
                box = box.parentElement
              box.setAttribute('data-fmt', '')
              box.style.textAlign = align
              return true
            })
          }
        />
      </div>
    </div>
  )
}
