import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { cache } from 'react'
import config from '@payload-config'

import { UserError } from '@/shared/actions'

export const getSession = cache(async () => {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return { payload, user: user as any }
})

/** Mọi trang và thao tác quản trị đều phải gọi hàm này (không chỉ dựa vào layout). */
export async function requireUser() {
  const session = await getSession()
  if (!session.user) redirect('/admin/login')
  return session
}

/** Như requireUser nhưng chỉ cho quản trị viên; người khác nhận thông báo lỗi. */
export async function requireAdmin(message: string) {
  const session = await requireUser()
  if (session.user.role !== 'admin') throw new UserError(message)
  return session
}
