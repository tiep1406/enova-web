'use client'
/** Hộp thoại của trình sửa: thêm khối, sửa khối động, lịch sử phiên bản, chọn ảnh. */
import { MediaPicker } from '@/admin/components/MediaPicker'
import { btn } from '@/admin/components/ui'
import type { Option } from '@/admin/resources'
import type { MediaItem } from '@/modules/media/media.types'
import type { PageVersion } from '@/modules/page-builder/actions'
import type { DynamicBlock } from '@/modules/page-builder/blocks/codec'
import { BlockForm, blankBlock } from './BlockForms'
import { blockLabel } from './canvas'
import { Modal } from './Modal'
import { panelBtn } from './shared'
import { DYNAMIC_TEMPLATES, NEWS_TEMPLATE, STATIC_TEMPLATES } from './templates'

export type Dialog =
  | { type: 'add' }
  | { type: 'block'; block: DynamicBlock; target: HTMLElement | null; error?: string; busy?: boolean }
  | { type: 'history'; versions: PageVersion[] | null }
  | { type: 'image'; target: HTMLImageElement }
  | null

type Props = {
  dialog: Dialog
  setDialog: React.Dispatch<React.SetStateAction<Dialog>>
  activeBlock: HTMLElement | null
  categories: Option[]
  names: Map<number, string>
  place: (html: string) => void
  addSnippet: (html: string) => void
  submitBlock: (state: Extract<Dialog, { type: 'block' }>) => void
  restore: (versionId: string) => void
  setImage: (target: HTMLImageElement, item: MediaItem) => void
}

export function EditorDialogs({
  dialog,
  setDialog,
  activeBlock,
  categories,
  names,
  place,
  addSnippet,
  submitBlock,
  restore,
  setImage,
}: Props) {
  return (
    <>
      {dialog?.type === 'add' && (
        <Modal title="Thêm khối" onClose={() => setDialog(null)} wide>
          <p className="mb-3 text-sm text-gray-500">
            Khối mới được chèn {activeBlock ? `ngay dưới khối “${blockLabel(activeBlock)}”` : 'ở cuối trang'}.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {STATIC_TEMPLATES.map((t) => (
              <button
                key={t.name}
                type="button"
                className="rounded-xl border border-gray-200 p-4 text-start hover:border-brand-500 dark:border-gray-800"
                onClick={() => place(t.html)}
              >
                <strong className="block text-sm text-gray-800 dark:text-white/90">{t.name}</strong>
                <span className="text-xs text-gray-500">{t.hint}</span>
              </button>
            ))}
            <button
              type="button"
              className="rounded-xl border border-gray-200 p-4 text-start hover:border-brand-500 dark:border-gray-800"
              onClick={() => addSnippet(NEWS_TEMPLATE)}
            >
              <strong className="block text-sm text-gray-800 dark:text-white/90">Tin tức mới nhất</strong>
              <span className="text-xs text-gray-500">Tự lấy 3 bài viết mới.</span>
            </button>
            {DYNAMIC_TEMPLATES.map((t) => (
              <button
                key={t.type}
                type="button"
                className="rounded-xl border border-gray-200 p-4 text-start hover:border-brand-500 dark:border-gray-800"
                onClick={() => setDialog({ type: 'block', block: blankBlock(t.type), target: null })}
              >
                <strong className="block text-sm text-gray-800 dark:text-white/90">{t.name}</strong>
                <span className="text-xs text-gray-500">{t.hint}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {dialog?.type === 'block' && (
        <Modal title={dialog.target ? 'Sửa khối' : 'Thêm khối mới'} onClose={() => setDialog(null)} wide>
          <BlockForm
            block={dialog.block}
            set={(patch) => setDialog((d) => (d?.type === 'block' ? { ...d, block: { ...d.block, ...patch } as DynamicBlock } : d))}
            categories={categories}
            names={names}
          />
          {dialog.error && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/15 dark:text-red-300">
              {dialog.error}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className={btn.outline} onClick={() => setDialog(null)}>
              Hủy
            </button>
            <button type="button" className={btn.primary} disabled={dialog.busy} onClick={() => submitBlock(dialog)}>
              {dialog.busy ? 'Đang dựng…' : dialog.target ? 'Cập nhật khối' : 'Chèn vào trang'}
            </button>
          </div>
        </Modal>
      )}
      {dialog?.type === 'history' && (
        <Modal title="Lịch sử phiên bản" onClose={() => setDialog(null)}>
          {!dialog.versions && <p className="text-sm text-gray-500">Đang tải…</p>}
          {dialog.versions?.length === 0 && <p className="text-sm text-gray-500">Chưa có phiên bản nào khác bản đang chạy.</p>}
          <ul className="space-y-2">
            {dialog.versions?.map((v) => (
              <li key={v.id} className="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-800">
                <span className="me-auto text-sm text-gray-700 dark:text-gray-300">
                  {new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh' }).format(
                    new Date(v.at),
                  )}
                  <span className="block text-xs text-gray-500">{v.title}</span>
                </span>
                <button type="button" className={panelBtn} onClick={() => restore(v.id)}>
                  Mở bản này
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
      {dialog?.type === 'image' && <MediaPicker onClose={() => setDialog(null)} onPick={(item) => setImage(dialog.target, item)} />}
    </>
  )
}
