/* eslint-disable @next/next/no-img-element */
import { redirect } from 'next/navigation'
import { getSession } from '@/modules/auth/session'
import { LoginForm } from '@/admin/components/LoginForm'

export const metadata = { title: 'Đăng nhập' }
export const dynamic = 'force-dynamic'

export default async function LoginPage() {
  if ((await getSession()).user) redirect('/admin')
  return (
    <div className="flex min-h-dvh bg-white dark:bg-gray-900">
      <div className="flex w-full flex-col justify-center px-6 py-12 lg:w-1/2">
        <div className="mx-auto w-full max-w-md">
          <img src="/assets/logo.svg" alt="" width={56} height={56} className="mb-6 lg:hidden" />
          <h1 className="mb-2 text-3xl font-semibold text-gray-800 dark:text-white/90">Đăng nhập</h1>
          <p className="mb-8 text-sm text-gray-500 dark:text-gray-400">Nhập email và mật khẩu để vào trang quản trị.</p>
          <LoginForm />
          <a href="/" className="mt-6 inline-block text-sm text-brand-500 hover:underline dark:text-brand-300">
            ← Về website
          </a>
        </div>
      </div>
      <div className="relative hidden items-center justify-center overflow-hidden bg-brand-950 lg:flex lg:w-1/2">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-20 [background-image:linear-gradient(#ffffff33_1px,transparent_1px),linear-gradient(90deg,#ffffff33_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(circle_at_center,transparent_20%,black_80%)]"
        />
        <div className="relative flex max-w-sm flex-col items-center px-8 text-center">
          <span className="mb-5 flex size-24 items-center justify-center rounded-3xl bg-white shadow-theme-xl">
            <img src="/assets/logo.svg" alt="" width={68} height={68} />
          </span>
          <p className="text-2xl font-bold text-white">ENOVA</p>
          <p className="mt-3 text-sm leading-6 text-white/60">Quản lý khách hàng, sản phẩm, dự án và nội dung website tại một nơi.</p>
        </div>
      </div>
    </div>
  )
}
