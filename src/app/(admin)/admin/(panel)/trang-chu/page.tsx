import { notFound, redirect } from 'next/navigation'
import { requireUser } from '@/modules/auth/session'

export const metadata = { title: 'Trang chủ' }

// Trang chủ được sửa bằng trình sửa trực quan chung.
export default async function HomeShortcut() {
  const { payload, user } = await requireUser()
  if (user.role !== 'admin') redirect('/admin')
  const home = (
    await payload.find({ collection: 'pages', where: { path: { equals: '/' } }, limit: 1, depth: 0, user, overrideAccess: false })
  ).docs[0]
  if (!home) notFound()
  redirect(`/admin/sua-trang/${home.id}`)
}
