import { requireUser } from '@/modules/auth/session'
import { Shell, type NavGroup } from '@/admin/components/Shell'
import { RESOURCES, ROLE_OPTIONS, canUse } from '@/admin/resources'
import type { IconName } from '@/admin/components/icons'

export const dynamic = 'force-dynamic'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { payload, user } = await requireUser()
  const allowed = (key: string) => canUse(RESOURCES[key], user)
  const fresh = allowed('khach-hang')
    ? (await payload.count({ collection: 'customer-leads', where: { status: { equals: 'new' } }, user, overrideAccess: false })).totalDocs
    : 0

  const item = (key: string, icon: IconName, badge?: number) =>
    allowed(key) ? [{ href: `/admin/${key}`, label: RESOURCES[key].title, icon, badge }] : []
  const editor = user.role !== 'sales'

  const nav: NavGroup[] = [
    {
      title: 'Tổng quan',
      items: [
        { href: '/admin', label: 'Bảng điều khiển', icon: 'grid' as IconName },
        ...item('khach-hang', 'users', fresh),
        { href: '/admin/traffic', label: 'Lượt truy cập', icon: 'chart' as IconName },
      ],
    },
    {
      title: 'Nội dung',
      items: [
        ...item('bai-viet', 'doc'),
        ...item('san-pham', 'box'),
        ...item('danh-muc', 'layout'),
        ...item('du-an', 'building'),
        ...(user.role === 'admin' ? [{ href: '/admin/trang-chu', label: 'Trang chủ', icon: 'grid' as IconName }] : []),
        ...item('trang', 'layout'),
        ...(user.role === 'admin' ? [{ href: '/admin/bang-gia', label: 'Bảng giá công cụ tính', icon: 'chart' as IconName }] : []),
        ...(editor
          ? [
              { href: '/admin/menu', label: 'Menu website', icon: 'menu' as IconName },
              { href: '/admin/giao-dien', label: 'Giao diện', icon: 'sun' as IconName },
            ]
          : []),
        ...(editor ? [{ href: '/admin/thu-vien', label: 'Thư viện ảnh', icon: 'image' as IconName }] : []),
      ],
    },
    {
      title: 'Hệ thống',
      items: [
        ...item('tai-khoan', 'key'),
        ...(editor ? [{ href: '/admin/cai-dat', label: 'Thông tin chung', icon: 'settings' as IconName }] : []),
      ],
    },
  ].filter((g) => g.items.length)

  return (
    <Shell
      nav={nav}
      user={{
        id: user.id,
        name: user.name || user.email,
        email: user.email,
        roleLabel: ROLE_OPTIONS.find((r) => r.value === user.role)?.label || '',
      }}
    >
      {children}
    </Shell>
  )
}
