'use client'
import { iconBtn } from '@/admin/components/editorKit'
import { Icon } from '@/admin/components/icons'
import { btn, cx } from '@/admin/components/ui'
import type { CalcSettings } from '@/modules/calculator/settings'

export type CalcVersion = { id: string; at: string; settings: CalcSettings }

export function HistoryDialog({
  versions,
  onClose,
  onPick,
}: {
  versions: CalcVersion[]
  onClose: () => void
  onPick: (settings: CalcSettings) => void
}) {
  return (
    <div
      className="fixed inset-0 z-99995 flex items-center justify-center bg-gray-900/60 p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Lịch sử bảng giá"
    >
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 dark:bg-gray-900">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800 dark:text-white/90">Lịch sử bảng giá</h2>
          <button type="button" className={iconBtn} onClick={onClose} aria-label="Đóng">
            <Icon name="close" />
          </button>
        </div>
        {!versions.length && <p className="text-sm text-gray-500">Chưa có bản nào khác bản đang chạy.</p>}
        <ul className="space-y-2">
          {versions.map((v) => (
            <li key={v.id} className="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-800">
              <span className="me-auto text-sm text-gray-700 dark:text-gray-300">
                Lưu lúc{' '}
                {new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh' }).format(
                  new Date(v.at),
                )}
              </span>
              <button type="button" className={cx(btn.outline, '!py-1.5 !text-xs')} onClick={() => onPick(v.settings)}>
                Mở bản này
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
