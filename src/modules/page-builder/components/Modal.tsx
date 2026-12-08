import { iconBtn } from '@/admin/components/editorKit'
import { Icon } from '@/admin/components/icons'
import { cx } from '@/admin/components/ui'

export function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
  wide?: boolean
}) {
  return (
    <div
      className="fixed inset-0 z-99995 flex items-center justify-center bg-gray-900/60 p-3"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cx(
          'flex max-h-[92vh] w-full flex-col rounded-2xl bg-white shadow-xl dark:bg-gray-900',
          wide ? 'max-w-4xl' : 'max-w-2xl',
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-3 dark:border-white/10">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">{title}</h2>
          <button type="button" className={iconBtn} onClick={onClose} aria-label="Đóng">
            <Icon name="close" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  )
}
