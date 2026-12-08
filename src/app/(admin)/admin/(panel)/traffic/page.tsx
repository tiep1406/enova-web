import Link from 'next/link'
import { RANGES, getTraffic, type Row } from '@/modules/analytics/reports'
import { requireUser } from '@/modules/auth/session'
import { AutoRefresh } from '@/modules/analytics/components/AutoRefresh'
import { TrafficChart } from '@/modules/analytics/components/TrafficChart'
import { PageHeader, card, cx, fmtDate } from '@/admin/components/ui'

export const metadata = { title: 'Lượt truy cập' }
export const dynamic = 'force-dynamic'

const fmt = new Intl.NumberFormat('vi-VN')
const one = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })

/** lowerIsBetter: với tỷ lệ thoát, giảm mới là tốt. */
function Change({ now, before, lowerIsBetter }: { now: number; before: number; lowerIsBetter?: boolean }) {
  if (!before) return <span className="text-xs text-gray-400">Chưa có kỳ trước để so</span>
  const pct = ((now - before) / before) * 100
  const good = lowerIsBetter ? pct < 0 : pct > 0
  return (
    <span
      className={cx(
        'text-xs font-medium',
        Math.abs(pct) < 0.05 ? 'text-gray-500' : good ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-400',
      )}
    >
      {pct > 0 ? '▲' : pct < 0 ? '▼' : '■'} {one.format(Math.abs(pct))}% <span className="font-normal text-gray-400">so với kỳ trước</span>
    </span>
  )
}

function Breakdown({
  title,
  rows,
  unit,
  empty = 'Chưa có dữ liệu.',
  share = true,
  linkPaths,
}: {
  title: string
  rows: Row[]
  unit: string
  empty?: string
  share?: boolean
  linkPaths?: boolean
}) {
  const total = rows.reduce((s, r) => s + r.value, 0)
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <section className={cx(card, 'min-w-0 p-5 md:p-6')}>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">{title}</h2>
        <span className="text-xs text-gray-400">{unit}</span>
      </div>
      {rows.length === 0 ? (
        <p className="py-4 text-sm text-gray-500">{empty}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.label}>
              <div className="mb-1 flex justify-between gap-3 text-sm">
                {linkPaths ? (
                  <a
                    href={r.label}
                    target="_blank"
                    rel="noreferrer"
                    className="truncate text-gray-700 hover:text-brand-500 dark:text-gray-300"
                    title={r.label}
                  >
                    {r.label === '/' ? '/ (Trang chủ)' : r.label}
                  </a>
                ) : (
                  <span className="truncate text-gray-700 dark:text-gray-300" title={r.label}>
                    {r.label}
                  </span>
                )}
                <span className="shrink-0 text-gray-800 tabular-nums dark:text-white/90">
                  <strong>{fmt.format(r.value)}</strong>
                  {share && total > 0 && (
                    <span className="ml-2 inline-block w-10 text-right text-xs text-gray-400">{Math.round((r.value / total) * 100)}%</span>
                  )}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div className="h-full rounded-full bg-brand-500 dark:bg-brand-400" style={{ width: `${(r.value / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default async function TrafficPage({ searchParams }: { searchParams: Promise<{ range?: string; staff?: string }> }) {
  const { payload, user } = await requireUser()
  const sp = await searchParams
  const range = RANGES.find((r) => r.key === sp.range) || RANGES[1]
  const staff = sp.staff === '1'
  const t = await getTraffic(payload, range.days, staff)

  const seesLeads = user.role !== 'editor'
  const leads = seesLeads
    ? (
        await payload.count({
          collection: 'customer-leads',
          where: { createdAt: { greater_than_equal: new Date(t.from).toISOString() } },
          user,
          overrideAccess: false,
        })
      ).totalDocs
    : 0

  const href = (r: string, s: boolean) => `/admin/traffic?range=${r}${s ? '&staff=1' : ''}`
  const stats = [
    {
      label: 'Khách truy cập',
      value: fmt.format(t.current.visitors),
      change: <Change now={t.current.visitors} before={t.previous.visitors} />,
      help: 'Đếm theo từng ngày: một người quay lại ngày khác được tính thêm một lần.',
    },
    {
      label: 'Lượt xem trang',
      value: fmt.format(t.current.views),
      change: <Change now={t.current.views} before={t.previous.views} />,
      help: 'Tổng số lần một trang được mở.',
    },
    {
      label: 'Phiên truy cập',
      value: fmt.format(t.current.sessions),
      change: <Change now={t.current.sessions} before={t.previous.sessions} />,
      help: 'Một lần ghé thăm trong một tab trình duyệt.',
    },
    {
      label: 'Trang / phiên',
      value: one.format(t.current.perSession),
      change: <Change now={t.current.perSession} before={t.previous.perSession} />,
      help: 'Số trang trung bình mỗi phiên.',
    },
    {
      label: 'Tỷ lệ thoát',
      value: `${one.format(t.current.bounce)}%`,
      change: <Change now={t.current.bounce} before={t.previous.bounce} lowerIsBetter />,
      help: 'Tỷ lệ phiên chỉ xem đúng một trang.',
    },
    ...(seesLeads
      ? [
          {
            label: 'Khách để lại liên hệ',
            value: fmt.format(leads),
            change: (
              <span className="text-xs text-gray-400">
                {t.current.visitors
                  ? `${one.format((leads / t.current.visitors) * 100)} liên hệ trên 100 khách truy cập`
                  : 'Chưa có khách truy cập'}
              </span>
            ),
            help: 'Số bản ghi khách đăng ký trong cùng khoảng thời gian.',
          },
        ]
      : []),
  ]

  return (
    <>
      <AutoRefresh />
      <PageHeader
        title="Lượt truy cập"
        description={`${range.days === 1 ? 'Hôm nay' : `Từ ${fmtDate(new Date(t.from).toISOString())} đến nay`} • Giờ Việt Nam • Tự làm mới mỗi 30 giây`}
      >
        <nav className="inline-flex rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800" aria-label="Khoảng thời gian">
          {RANGES.map((r) => (
            <Link
              key={r.key}
              href={href(r.key, staff)}
              aria-current={r.key === range.key ? 'page' : undefined}
              className={cx(
                'rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap',
                r.key === range.key
                  ? 'bg-white text-gray-900 shadow-theme-xs dark:bg-gray-700 dark:text-white'
                  : 'text-gray-500 hover:text-gray-800 dark:text-gray-400',
              )}
            >
              {r.label}
            </Link>
          ))}
        </nav>
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="flex flex-wrap items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <span className={cx('size-2.5 rounded-full', t.live ? 'animate-pulse bg-green-500' : 'bg-gray-300 dark:bg-gray-700')} />
          <strong>{fmt.format(t.live)}</strong> khách trong 5 phút qua
          {t.livePages.length > 0 && (
            <span className="text-gray-400">• {t.livePages.map((p) => `${p.label} (${p.value})`).join(', ')}</span>
          )}
        </p>
        <Link href={href(range.key, !staff)} className="text-sm text-gray-500 underline hover:text-brand-500">
          {staff ? 'Ẩn lượt xem của nhân viên' : 'Tính cả lượt xem của nhân viên'}
        </Link>
      </div>

      {t.current.views === 0 && (
        <p className="mb-6 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
          Chưa có lượt truy cập nào trong khoảng này. Lượt xem của người đang đăng nhập quản trị không được tính mặc định. Để thử, mở
          website bằng cửa sổ ẩn danh.
        </p>
      )}

      <div className={cx('grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3', seesLeads ? '2xl:grid-cols-6' : '2xl:grid-cols-5')}>
        {stats.map((s) => (
          <div key={s.label} className={cx(card, 'p-4 md:p-5')} title={s.help}>
            <p className="text-sm text-gray-500 dark:text-gray-400">{s.label}</p>
            <p className="mt-2 mb-1 text-2xl font-bold text-gray-800 dark:text-white/90">{s.value}</p>
            {s.change}
          </div>
        ))}
      </div>

      <section className={cx(card, 'mt-6 p-5 md:p-6')}>
        <h2 className="mb-3 text-base font-semibold text-gray-800 dark:text-white/90">{range.days === 1 ? 'Theo giờ' : 'Theo ngày'}</h2>
        <TrafficChart data={t.buckets} />
      </section>

      <div className="mt-6 grid gap-4 md:gap-6 xl:grid-cols-2">
        <section className={cx(card, 'min-w-0 overflow-hidden')}>
          <h2 className="px-5 py-4 text-base font-semibold text-gray-800 md:px-6 dark:text-white/90">Trang được xem nhiều</h2>
          {t.pages.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-gray-500">Chưa có dữ liệu.</p>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="w-full table-fixed text-sm">
                <thead className="border-y border-gray-100 text-xs text-gray-500 dark:border-white/5">
                  <tr>
                    <th className="px-5 py-3 text-left font-medium md:px-6">Trang</th>
                    <th className="w-24 px-3 py-3 text-right font-medium">Lượt xem</th>
                    <th className="w-20 px-5 py-3 text-right font-medium md:px-6">Khách</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 tabular-nums dark:divide-white/5">
                  {t.pages.map((p) => (
                    <tr key={p.label}>
                      <td className="truncate px-5 py-3 md:px-6">
                        <a
                          href={p.label}
                          target="_blank"
                          rel="noreferrer"
                          className="text-gray-700 hover:text-brand-500 dark:text-gray-300"
                          title={p.label}
                        >
                          {p.label === '/' ? '/ (Trang chủ)' : p.label}
                        </a>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-gray-800 dark:text-white/90">{fmt.format(p.value)}</td>
                      <td className="px-5 py-3 text-right text-gray-500 md:px-6">{fmt.format(p.extra || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <div className="min-w-0 space-y-4 md:space-y-6">
          <Breakdown title="Nguồn truy cập" unit="Phiên" rows={t.sources} />
          <Breakdown title="Trang vào đầu tiên" unit="Phiên" rows={t.entries} share={false} linkPaths />
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:gap-6 md:grid-cols-2 xl:grid-cols-4">
        <Breakdown title="Thiết bị" unit="Khách" rows={t.devices} />
        <Breakdown title="Trình duyệt" unit="Khách" rows={t.browsers} />
        <Breakdown title="Hệ điều hành" unit="Khách" rows={t.systems} />
        <Breakdown
          title="Chiến dịch"
          unit="Phiên"
          rows={t.campaigns}
          empty="Thêm ?utm_source=…&utm_campaign=… vào link quảng cáo để theo dõi."
        />
      </div>
    </>
  )
}
