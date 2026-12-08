'use server'

import { login, logout } from '@payloadcms/next/auth'
import { redirect } from 'next/navigation'
import config from '@payload-config'

import type { ActionState } from '@/shared/actions'
import { requireUser } from './session'

export async function loginAction(_: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get('email') || '').trim()
  const password = String(form.get('password') || '')
  try {
    await login({ collection: 'users', config, email, password })
  } catch (err: any) {
    return {
      error:
        err?.name === 'LockedAuth' ? 'Tài khoản tạm khóa do nhập sai nhiều lần. Thử lại sau 10 phút.' : 'Email hoặc mật khẩu không đúng.',
      at: Date.now(),
    }
  }
  redirect('/admin')
}

export async function logoutAction() {
  await requireUser()
  await logout({ config })
  redirect('/admin/login')
}
