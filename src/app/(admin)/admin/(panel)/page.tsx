import Link from 'next/link'
import type { Where } from 'payload'
import { requireUser } from '@/modules/auth/session'
import { Icon, type IconName } from '@/admin/components/icons'
import { LeadBadge, PageHeader, btn, card, cx, fmtDate } from '@/admin/components/ui'
import { LEAD_STATUS } from '@/modules/leads/status'

export const metadata = { title: 'Bảng điều khiển' }

const DAY = 86_400_000
const TZ = 7 * 3_600_000 // Việt Nam, không có giờ mùa hè
const startOfDay = (t: number) => Math.floor((t + TZ) / DAY) * DAY - TZ
const fmt = new Intl.NumberFormat('vi-VN')

type Point = { key: string; value: number }

function BarChart({ title, data, color }: { title: string; data: Point[]; color: string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <section className={cx(card, 'p-5 md:p-6')}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">{title}</h2>
        <span className="text-sm text-gray-500">{fmt.format(data.reduce((s, d) => s + d.value, 0))} trong 14 ngày</span>
      </div>
      <div
        className="flex h-48 items-stretch gap-1 sm:gap-2"
        role="img"
        aria-label={`${title}: ${data.map((d) => `${d.key}: ${d.value}`).join(', ')}`}
      >
        {data.map((d) => (
          <div key={d.key} className="group flex min-w-0 flex-1 flex-col items-center" title={`${d.key}: ${d.value}`}>
            <span className="h-5 text-xs text-gray-500 opacity-0 group-hover:opacity-100">{d.value}</span>
            <div className="flex w-full flex-1 items-end justify-center border-b border-gray-200 dark:border-gray-800">
              <div className={cx('w-full max-w-6 rounded-t-md', color)} style={{ height: `${(d.value / max) * 100}%` }} />
            </div>
            <span className="pt-2 text-[11px] text-gray-400">{d.key.slice(0, 2)}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

function Metric({
  icon,
  title,
  value,
  href,
  highlight,
}: {
  icon: IconName
  title: string
  value: string | number
  href?: string
  highlight?: boolean
}) {
  const body = (
    <>
      <span
        className={cx(
          'flex size-12 items-center justify-center rounded-xl',
          highlight
            ? 'bg-orange-50 text-orange-600 dark:bg-orange-500/15'
            : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-white/90',
        )}
      >
        <Icon name={icon} className="size-6" />
      </span>
      <span className="mt-5 block text-sm text-gray-500 dark:text-gray-400">{title}</span>
      <span className="mt-2 block text-title-sm font-bold text-gray-800 dark:text-white/90">
        {typeof value === 'number' ? fmt.format(value) : value}
      </span>
    </>
  )
  const cls = cx(
    card,
    'block p-5 md:p-6',
    highlight && 'border-orange-300 dark:border-orange-500/40',
    href && 'transition hover:shadow-theme-md',
  )
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

export default async function Dashboard() {
  const { payload, user } = await requireUser()
  const now = Date.now()
  const today = startOfDay(now)
  const seesLeads = user.role !== 'editor'
  const count = async (collection: 'customer-leads' | 'page-views' | 'posts' | 'products' | 'projects', where?: Where) =>
    (await payload.count({ collection, where, user, overrideAccess: false })).totalDocs
  const since = (t: number): Where => ({ createdAt: { greater_than_equal: new Date(t).toISOString() } })
  const notStaff: Where = { internal: { not_equals: true } }

  const series = (collection: 'customer-leads' | 'page-views') =>
    Promise.all(
      Array.from({ length: 14 }, async (_, i) => {
        const day = today - (13 - i) * DAY
        const value = await count(collection, {
          and: [
            { createdAt: { greater_than_equal: new Date(day).toISOString() } },
            { createdAt: { less_than: new Date(day + DAY).toISOString() } },
            ...(collection === 'page-views' ? [notStaff] : []),
          ],
        })
        return {
          key: new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit' }).format(day),
          value,
        }
      }),
    )

  const [views, posts, products, projects, viewSeries] = await Promise.all([
    count('page-views', { and: [since(today), notStaff] }),
    count('posts'),
    count('products'),
    count('projects'),
    series('page-views'),
  ])

  const leads = seesLeads
    ? await (async () => {
        const [month, total, leadSeries, latest, byStatus] = await Promise.all([
          count('customer-leads', since(now - 30 * DAY)),
          count('customer-leads'),
          series('customer-leads'),
          payload.find({ collection: 'customer-leads', sort: '-createdAt', limit: 6, depth: 0, user, overrideAccess: false }),
          Promise.all(
            Object.keys(LEAD_STATUS).map(async (k) => ({ key: k, value: await count('customer-leads', { status: { equals: k } }) })),
          ),
        ])
        const of = (k: string) => byStatus.find((s) => s.key === k)!.value
        return { month, total, leadSeries, latest: latest.docs as any[], byStatus, fresh: of('new'), won: of('won') }
      })()
    : null

  return (
    <>
      <PageHeader title={`Xin chào, ${user.name}`} description="Tổng quan hoạt động website ENOVA">
        {user.role !== 'sales' && (
          <>
            <Link href="/admin/bai-viet/new" className={btn.primary}>
              <Icon name="plus" /> Viết bài
            </Link>
            <Link href="/admin/san-pham/new" className={btn.outline}>
              <Icon name="plus" /> Sản phẩm
            </Link>
            <Link href="/admin/du-an/new" className={btn.outline}>
              <Icon name="plus" /> Dự án
            </Link>
          </>
        )}
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 xl:grid-cols-4">
        {leads ? (
          <>
            <Metric
              icon="phone"
              title="Khách mới chờ gọi"
              value={leads.fresh}
              href="/admin/khach-hang?filter=new"
              highlight={leads.fresh > 0}
            />
            <Metric icon="users" title="Khách trong 30 ngày" value={leads.month} href="/admin/khach-hang" />
            <Metric icon="chart" title="Tỷ lệ chốt" value={leads.total ? `${Math.round((leads.won / leads.total) * 100)}%` : '—'} />
            <Metric icon="eye" title="Lượt xem hôm nay" value={views} href="/admin/traffic?range=today" />
          </>
        ) : (
          <>
            <Metric icon="eye" title="Lượt xem hôm nay" value={views} href="/admin/traffic?range=today" />
            <Metric icon="doc" title="Bài viết" value={posts} href="/admin/bai-viet" />
            <Metric icon="box" title="Sản phẩm" value={products} href="/admin/san-pham" />
            <Metric icon="building" title="Dự án" value={projects} href="/admin/du-an" />
          </>
        )}
      </div>

      <div className={cx('mt-6 grid gap-4 md:gap-6', leads && 'lg:grid-cols-2')}>
        {leads && <BarChart title="Khách đăng ký" data={leads.leadSeries} color="bg-brand-500" />}
        <BarChart title="Lượt xem trang" data={viewSeries} color="bg-orange-400" />
      </div>

      {leads && (
        <div className="mt-6 grid gap-4 md:gap-6 xl:grid-cols-3">
          <section className={cx(card, 'min-w-0 overflow-hidden xl:col-span-2')}>
            <div className="flex items-center justify-between px-5 py-4 md:px-6">
              <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Khách mới nhất</h2>
              <Link href="/admin/khach-hang" className="text-sm font-medium text-brand-500 dark:text-brand-300">
                Xem tất cả →
              </Link>
            </div>
            {leads.latest.length === 0 ? (
              <p className="px-6 pb-8 text-sm text-gray-500">Chưa có khách đăng ký. Khách gửi form trên website sẽ hiện ở đây.</p>
            ) : (
              <div className="relative overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="border-y border-gray-100 text-left text-xs text-gray-500 dark:border-white/5">
                    <tr>
                      <th className="px-6 py-3 font-medium">Khách hàng</th>
                      <th className="px-6 py-3 font-medium">Điện thoại</th>
                      <th className="px-6 py-3 font-medium">Thời gian</th>
                      <th className="px-6 py-3 font-medium">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 whitespace-nowrap dark:divide-white/5">
                    {leads.latest.map((l) => (
                      <tr key={l.id}>
                        <td className="px-6 py-3.5">
                          <Link
                            href={`/admin/khach-hang/${l.id}`}
                            className="font-medium text-gray-800 hover:text-brand-500 dark:text-white/90"
                          >
                            {l.name}
                          </Link>
                        </td>
                        <td className="px-6 py-3.5">
                          <a href={`tel:${l.phone}`} className="text-gray-500">
                            {l.phone}
                          </a>
                        </td>
                        <td className="px-6 py-3.5 text-gray-500">{fmtDate(l.createdAt, true)}</td>
                        <td className="px-6 py-3.5">
                          <LeadBadge value={l.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={cx(card, 'p-5 md:p-6')}>
            <h2 className="mb-5 text-base font-semibold text-gray-800 dark:text-white/90">Phễu bán hàng</h2>
            <ul className="space-y-4">
              {leads.byStatus.map((s) => (
                <li key={s.key}>
                  <Link
                    href={`/admin/khach-hang?filter=${s.key}`}
                    className="mb-1.5 flex justify-between text-sm text-gray-700 hover:text-brand-500 dark:text-gray-300"
                  >
                    <span>{LEAD_STATUS[s.key].label}</span>
                    <strong>{s.value}</strong>
                  </Link>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{ width: `${leads.total ? (s.value / leads.total) * 100 : 0}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  )
}
