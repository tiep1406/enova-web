'use client'
import { startTransition, useActionState, useState } from 'react'
import { loginAction } from '@/modules/auth/actions'
import { Icon } from './icons'
import { btn, input, label } from './ui'

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {})
  const [show, setShow] = useState(false)
  return (
    <form
      method="post"
      className="space-y-5"
      onSubmit={(e) => {
        // Gọi action thủ công để React không xóa dữ liệu form khi đăng nhập lỗi.
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        startTransition(() => action(data))
      }}
    >
      {state.error && (
        <p
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-400"
        >
          {state.error}
        </p>
      )}
      <div>
        <label className={label} htmlFor="email">
          Email
        </label>
        <input className={input} id="email" name="email" type="email" autoComplete="username" required />
      </div>
      <div>
        <label className={label} htmlFor="password">
          Mật khẩu
        </label>
        <div className="relative">
          <input
            className={`${input} pe-11`}
            id="password"
            name="password"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            className="absolute top-1/2 right-4 -translate-y-1/2 text-gray-500"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            aria-pressed={show}
          >
            <Icon name="eye" />
          </button>
        </div>
      </div>
      <button type="submit" className={`${btn.primary} w-full`} disabled={pending}>
        {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
      </button>
    </form>
  )
}
