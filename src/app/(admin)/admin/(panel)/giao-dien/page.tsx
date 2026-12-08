import { redirect } from 'next/navigation'
import { requireUser } from '@/modules/auth/session'
import { ThemeForm } from '@/modules/appearance/components/ThemeForm'
import { PageHeader } from '@/admin/components/ui'
import { DEFAULT_THEME, normalizeTheme } from '@/modules/appearance/theme'

export const metadata = { title: 'Giao diện' }

export default async function ThemePage() {
  const { payload, user } = await requireUser()
  if (user.role === 'sales') redirect('/admin')
  const saved = (await payload.findGlobal({ slug: 'theme', depth: 0 })) as any
  return (
    <>
      <PageHeader title="Giao diện" description="Logo, màu, phông và cỡ chữ cho toàn website (không ảnh hưởng trang quản trị)." />
      <ThemeForm initial={saved?.value ? normalizeTheme(saved.value) : DEFAULT_THEME} />
    </>
  )
}
