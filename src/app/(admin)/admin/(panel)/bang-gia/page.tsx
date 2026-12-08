import { redirect } from 'next/navigation'
import { requireUser } from '@/modules/auth/session'
import { loadCalcAction } from '@/modules/calculator/actions'
import { CalcEditor } from '@/modules/calculator/components/CalcEditor'
import { PageHeader } from '@/admin/components/ui'

export const metadata = { title: 'Bảng giá công cụ tính' }

export default async function CalcPage() {
  const { user } = await requireUser()
  if (user.role !== 'admin') redirect('/admin')
  const loaded = await loadCalcAction()
  if (!loaded.ok) throw new Error(loaded.error)
  return (
    <>
      <PageHeader title="Bảng giá công cụ tính" description="Sửa giá và thông số đầu vào; bảng combo và công cụ ước tính tự tính lại." />
      <CalcEditor initial={{ settings: loaded.settings, hash: loaded.hash, custom: loaded.custom }} />
    </>
  )
}
