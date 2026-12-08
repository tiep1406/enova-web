'use client'
/** Bảng thuộc tính của phần tử đang chọn trên bản xem trước. */
import { Icon } from '@/admin/components/icons'
import { btn, checkbox, cx, input, label } from '@/admin/components/ui'
import { HREF } from '@/modules/appearance/menu'
import type { DynamicBlock } from '@/modules/page-builder/blocks/codec'
import { dynamicData, elementKind, lockedRoot } from './canvas'
import { clean, panelBtn } from './shared'

type Props = {
  canvas: HTMLElement
  sel: HTMLElement
  isBlock: boolean
  editing: boolean
  select: (el: HTMLElement | null) => void
  step: (el: HTMLElement, direction: -1 | 1) => void
  copy: (el: HTMLElement) => void
  hide: (el: HTMLElement) => void
  remove: (el: HTMLElement) => void
  changed: () => void
  onError: (message: string) => void
  onEditBlock: (block: DynamicBlock, target: HTMLElement) => void
  onChangeImage: (target: HTMLImageElement) => void
}

export function Inspector({
  canvas: c,
  sel,
  isBlock,
  editing,
  select,
  step,
  copy,
  hide,
  remove,
  changed,
  onError,
  onEditBlock,
  onChangeImage,
}: Props) {
  const anchor =
    sel && c ? ((sel.closest('a') && c.contains(sel.closest('a')) ? sel.closest('a') : null) as HTMLAnchorElement | null) : null
  const image = sel?.tagName === 'IMG' ? (sel as HTMLImageElement) : null
  const dynamic = sel ? (dynamicData(sel) as DynamicBlock | null) : null
  // Khung chứa trực tiếp phần tự động cũng được coi là phần tự động.
  const locked = Boolean(sel && c && (lockedRoot(c, sel) || sel.querySelector(':scope > sx-token')))
  const parent = sel?.parentElement && sel.parentElement !== c && sel.parentElement.tagName !== 'MAIN' ? sel.parentElement : null

  return (
    <section className="space-y-3 border-b border-gray-200 p-4 dark:border-gray-800" data-inspector>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-gray-800 dark:text-white/90">Đang chọn: {elementKind(sel)}</p>
        <button type="button" className="text-xs text-gray-500 underline" onClick={() => select(null)}>
          Bỏ chọn
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {parent && !isBlock && (
          <button type="button" className={panelBtn} onClick={() => select(parent)}>
            Chọn khung ngoài
          </button>
        )}
        <button type="button" className={panelBtn} onClick={() => step(sel, -1)}>
          ↑ Lên
        </button>
        <button type="button" className={panelBtn} onClick={() => step(sel, 1)}>
          ↓ Xuống
        </button>
        <button type="button" className={panelBtn} onClick={() => copy(sel)}>
          Nhân bản
        </button>
        <button type="button" className={panelBtn} onClick={() => hide(sel)}>
          {sel.hasAttribute('data-sx-hidden') ? 'Hiện lại' : 'Ẩn'}
        </button>
        <button type="button" className={cx(panelBtn, '!text-red-600')} onClick={() => remove(sel)}>
          Xóa
        </button>
      </div>
      {dynamic && (
        <button type="button" className={cx(btn.primary, 'w-full')} onClick={() => onEditBlock(structuredClone(dynamic), sel)}>
          Sửa nội dung khối
        </button>
      )}
      {locked && !dynamic && (
        <p className="rounded-lg bg-gray-100 p-3 text-xs text-gray-600 dark:bg-white/5 dark:text-gray-400">
          Phần này tự lấy dữ liệu (tin tức, dự án…) hoặc là biểu mẫu, biểu tượng. Bạn di chuyển, ẩn, xóa được nhưng không sửa chữ bên trong.
        </p>
      )}
      {image && (
        <div className="space-y-2">
          <button type="button" className={cx(btn.primary, 'w-full')} onClick={() => onChangeImage(image)}>
            <Icon name="image" /> Đổi ảnh
          </button>
          <label className="block">
            <span className={label}>Mô tả ảnh (cho Google và người khiếm thị)</span>
            <input
              className={input}
              value={image.getAttribute('alt') || ''}
              onChange={(e) => {
                image.setAttribute('alt', e.target.value)
                changed()
              }}
            />
          </label>
        </div>
      )}
      {anchor && !locked && (
        <div className="space-y-2">
          <label className="block">
            <span className={label}>Đường dẫn khi bấm</span>
            <input
              key={clean(anchor.getAttribute('href') || '')}
              className={input}
              list="editor-links"
              defaultValue={clean(anchor.getAttribute('href') || '')}
              aria-label="Đường dẫn khi bấm"
              onBlur={(e) => {
                const value = e.target.value.trim()
                if (value === clean(anchor.getAttribute('href') || '')) return
                if (!HREF.test(value)) return onError(`Đường dẫn “${value}” không hợp lệ. Ví dụ đúng: /lien-he hoặc https://…`)
                anchor.setAttribute('href', value)
                changed()
              }}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input
              type="checkbox"
              className={checkbox}
              checked={anchor.target === '_blank'}
              onChange={(e) => {
                if (e.target.checked) {
                  anchor.setAttribute('target', '_blank')
                  anchor.setAttribute('rel', 'noopener noreferrer')
                } else {
                  anchor.removeAttribute('target')
                  anchor.removeAttribute('rel')
                }
                changed()
              }}
            />{' '}
            Mở trong tab mới
          </label>
        </div>
      )}
      {editing && <p className="text-xs text-gray-500">Đang gõ trực tiếp trên trang. Enter để xuống dòng, Esc để thôi sửa.</p>}
    </section>
  )
}
