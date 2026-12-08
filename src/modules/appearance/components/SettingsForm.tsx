'use client'
import { startTransition, useActionState } from 'react'
import { saveSettingsAction } from '@/modules/appearance/actions'
import { btn, card, cx, input, label } from '@/admin/components/ui'

const FIELDS = [
  ['phoneDisplay', 'Hotline hiển thị'],
  ['phoneIntl', 'Số gọi (dạng +84…)'],
  ['zaloPhone', 'Số Zalo'],
  ['email', 'Email'],
  ['addressLong', 'Địa chỉ đầy đủ (thanh trên cùng, menu)', true],
  ['addressShort', 'Địa chỉ rút gọn (chân trang)', true],
  ['hours', 'Giờ làm việc', true],
  ['facebook', 'Link Facebook', true],
  ['youtube', 'Link YouTube', true],
] as const

export function SettingsForm({ values }: { values: Record<string, string> }) {
  const [state, action, pending] = useActionState(saveSettingsAction, {})
  return (
    <form
      method="post"
      className={cx(card, 'max-w-4xl p-5 md:p-6')}
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        startTransition(() => action(data))
      }}
    >
      <div className="grid gap-5 md:grid-cols-2">
        {FIELDS.map(([name, text, wide]) => (
          <div key={name} className={cx(wide && 'md:col-span-2')}>
            <label className={label} htmlFor={name}>
              {text}
            </label>
            <input
              className={input}
              id={name}
              name={name}
              type={name === 'email' ? 'email' : 'text'}
              defaultValue={values[name] || ''}
              required={['phoneDisplay', 'phoneIntl', 'zaloPhone', 'email'].includes(name)}
            />
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3" aria-live="polite">
        <button type="submit" className={btn.primary} disabled={pending}>
          {pending ? 'Đang lưu…' : 'Lưu thay đổi'}
        </button>
        {state.ok && (
          <span role="status" className="text-sm text-green-600">
            {state.ok}
          </span>
        )}
        {state.error && (
          <span role="alert" className="text-sm text-red-600">
            {state.error}
          </span>
        )}
      </div>
    </form>
  )
}
