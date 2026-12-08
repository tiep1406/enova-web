import { getSession } from '@/modules/auth/session'
import { fmtDate } from '@/admin/components/ui'
import { RESOURCES, STATUS_OPTIONS, canUse } from '@/admin/resources'

export const dynamic = 'force-dynamic'

// Thêm dấu ' trước ô bắt đầu bằng ký tự công thức để Excel không thực thi.
const csv = (v: unknown) => {
  let s = String(v ?? '')
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return `"${s.replace(/"/g, '""')}"`
}

export async function GET(req: Request) {
  const { payload, user } = await getSession()
  if (!user || !canUse(RESOURCES['khach-hang'], user)) return new Response('Không có quyền', { status: 403 })
  const filter = new URL(req.url).searchParams.get('filter') || ''
  const { docs } = await payload.find({
    collection: 'customer-leads',
    where: STATUS_OPTIONS.some((o) => o.value === filter) ? { status: { equals: filter } } : {},
    sort: '-createdAt',
    limit: 10_000,
    depth: 1,
    user,
    overrideAccess: false,
  })
  const rows = [
    ['Ngày gửi', 'Họ tên', 'Điện thoại', 'Khu vực', 'Loại công trình', 'Nội dung', 'Trạng thái', 'Phụ trách', 'Ghi chú', 'Nguồn'],
    ...(docs as any[]).map((d) => [
      fmtDate(d.createdAt, true),
      d.name,
      d.phone,
      d.location,
      d.type,
      d.message,
      STATUS_OPTIONS.find((o) => o.value === d.status)?.label,
      d.assignee?.name,
      d.notes,
      d.source,
    ]),
  ]
  return new Response('﻿' + rows.map((r) => r.map(csv).join(',')).join('\r\n'), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="khach-dang-ky-${new Date().toISOString().slice(0, 10)}.csv"`,
      'cache-control': 'no-store',
    },
  })
}
