'use client'
/** Thanh trên cùng: thoát, kích thước xem thử, hoàn tác, lịch sử, lưu nháp, xuất bản. */
import Link from 'next/link'

import { btn, cx } from '@/admin/components/ui'
import { panelBtn } from './shared'

export type Device = 'desktop' | 'mobile'

type Props = {
  title: string
  path: string
  dirty: boolean
  hasDraft: boolean
  busy: string
  device: Device
  onDevice: (device: Device) => void
  canUndo: boolean
  canRedo: boolean
  onTravel: (step: -1 | 1) => void
  onHistory: () => void
  onDiscard: () => void
  onSaveDraft: () => void
  onPublish: () => void
  onLeave: (e: React.MouseEvent) => void
}

export function EditorHeader({
  title,
  path,
  dirty,
  hasDraft,
  busy,
  device,
  onDevice,
  canUndo,
  canRedo,
  onTravel,
  onHistory,
  onDiscard,
  onSaveDraft,
  onPublish,
  onLeave,
}: Props) {
  return (
    <header className="flex flex-wrap items-center gap-2 border-b border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
      <Link href="/admin/trang" onClick={onLeave} className={panelBtn}>
        ← Thoát
      </Link>
      <div className="me-auto min-w-0">
        <p className="max-w-[40vw] truncate text-sm font-semibold text-gray-800 dark:text-white/90">{title}</p>
        <p className="text-xs text-gray-500">
          {path}
          {dirty ? ' • có thay đổi chưa lưu' : hasDraft ? ' • bản nháp chưa xuất bản' : ''}
        </p>
      </div>
      <div className="flex rounded-lg border border-gray-300 p-0.5 dark:border-gray-700">
        {(
          [
            ['desktop', 'Máy tính'],
            ['mobile', 'Điện thoại'],
          ] as const
        ).map(([value, text]) => (
          <button
            key={value}
            type="button"
            aria-pressed={device === value}
            className={cx(
              'rounded-md px-3 py-1.5 text-xs font-medium',
              device === value ? 'bg-brand-500 text-white' : 'text-gray-600 dark:text-gray-300',
            )}
            onClick={() => onDevice(value)}
          >
            {text}
          </button>
        ))}
      </div>
      <button type="button" className={panelBtn} disabled={!canUndo} onClick={() => onTravel(-1)} title="Ctrl+Z">
        ↶ Hoàn tác
      </button>
      <button type="button" className={panelBtn} disabled={!canRedo} onClick={() => onTravel(1)} title="Ctrl+Y">
        ↷ Làm lại
      </button>
      <button type="button" className={panelBtn} onClick={onHistory}>
        Lịch sử
      </button>
      {(hasDraft || dirty) && (
        <button type="button" className={panelBtn} disabled={Boolean(busy)} onClick={onDiscard}>
          Bỏ thay đổi
        </button>
      )}
      <button type="button" className={panelBtn} disabled={Boolean(busy) || !dirty} onClick={onSaveDraft}>
        {busy === 'draft' ? 'Đang lưu…' : 'Lưu nháp'}
      </button>
      <button type="button" className={cx(btn.primary, '!py-2')} disabled={Boolean(busy) || (!dirty && !hasDraft)} onClick={onPublish}>
        {busy === 'publish' ? 'Đang xuất bản…' : 'Xuất bản'}
      </button>
    </header>
  )
}
