import { redirect } from 'next/navigation'
import { requireUser } from '@/modules/auth/session'
import { SettingsForm } from '@/modules/appearance/components/SettingsForm'
import { PageHeader } from '@/admin/components/ui'

export const metadata = { title: 'Thông tin chung' }

export default async function SettingsPage() {
  const { payload, user } = await requireUser()
  if (user.role === 'sales') redirect('/admin')
  const settings = (await payload.findGlobal({ slug: 'settings', depth: 0, user, overrideAccess: false })) as any
  return (
    <>
      <PageHeader title="Thông tin chung" description="Sửa một lần, áp dụng cho tất cả các trang trên website." />
      <SettingsForm values={settings} />
    </>
  )
}
