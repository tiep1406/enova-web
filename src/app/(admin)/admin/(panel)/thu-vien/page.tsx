import { redirect } from 'next/navigation'
import { requireUser } from '@/modules/auth/session'
import { MediaLibrary } from '@/admin/components/MediaLibrary'
import { PageHeader } from '@/admin/components/ui'

export const metadata = { title: 'Thư viện ảnh' }

export default async function MediaPage() {
  const { user } = await requireUser()
  if (user.role === 'sales') redirect('/admin')
  return (
    <>
      <PageHeader title="Thư viện ảnh" description="Ảnh dùng cho bài viết, sản phẩm và dự án. Web tự thu nhỏ theo màn hình người xem." />
      <MediaLibrary />
    </>
  )
}
