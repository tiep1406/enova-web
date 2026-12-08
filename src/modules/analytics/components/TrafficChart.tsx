// Cột đôi: lượt xem và khách truy cập (cùng đơn vị, một trục).
// Cặp màu đã kiểm tra phân biệt được với người mù màu ở cả nền sáng và tối.
import type { Bucket } from '@/modules/analytics/reports'
import { cx } from '@/admin/components/ui'

const VIEWS = 'bg-[#0f7a58] dark:bg-[#199e74]'
const VISITORS = 'bg-[#d97706]'
const fmt = new Intl.NumberFormat('vi-VN')

const niceMax = (v: number) => {
  if (v <= 4) return 4
  const step = 10 ** Math.floor(Math.log10(v))
  return [1, 2, 2.5, 4, 5, 10].map((m) => m * step).find((n) => n >= v)!
}

export function TrafficChart({ data }: { data: Bucket[] }) {
  const max = niceMax(Math.max(...data.map((d) => d.views), 0))
  // Chỉ ghi một số nhãn trục ngang để không chồng chữ.
  const every = Math.ceil(data.length / 12)
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-5 text-sm text-gray-600 dark:text-gray-300">
        <span className="flex items-center gap-2">
          <i className={cx('size-3 rounded-sm', VIEWS)} /> Lượt xem trang
        </span>
        <span className="flex items-center gap-2">
          <i className={cx('size-3 rounded-sm', VISITORS)} /> Khách truy cập
        </span>
      </div>
      <div className="flex gap-3">
        <div className="flex h-56 flex-col justify-between text-right text-[11px] text-gray-400 tabular-nums" aria-hidden="true">
          {[max, max / 2, 0].map((v) => (
            <span key={v} className="-my-2">
              {fmt.format(v)}
            </span>
          ))}
        </div>
        <div className="custom-scrollbar min-w-0 flex-1 overflow-x-auto pt-0.5">
          <div style={{ minWidth: data.length * 11 }}>
            <div className="relative h-56">
              {[0, 50].map((top) => (
                <div key={top} className="absolute inset-x-0 border-t border-gray-100 dark:border-gray-800" style={{ top: `${top}%` }} />
              ))}
              <div className="absolute inset-0 flex items-stretch border-b border-gray-300 dark:border-gray-700">
                {data.map((d, i) => (
                  <div
                    key={d.key}
                    tabIndex={0}
                    aria-label={`${d.full}: ${d.views} lượt xem, ${d.visitors} khách`}
                    className="group relative flex min-w-0 flex-1 items-end justify-center gap-0.5 px-px outline-hidden hover:bg-gray-100/70 focus-visible:bg-gray-100 dark:hover:bg-white/5"
                  >
                    <i className={cx('w-1/2 max-w-3.5 rounded-t', VIEWS)} style={{ height: `${(d.views / max) * 100}%` }} />
                    <i className={cx('w-1/2 max-w-3.5 rounded-t', VISITORS)} style={{ height: `${(d.visitors / max) * 100}%` }} />
                    <div
                      className={cx(
                        'pointer-events-none absolute top-2 z-10 hidden rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs whitespace-nowrap text-gray-700 shadow-theme-lg group-hover:block group-focus-visible:block dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200',
                        i < data.length / 2 ? 'left-1/2' : 'right-1/2',
                      )}
                    >
                      <p className="mb-1 font-semibold">{d.full}</p>
                      <p className="flex items-center gap-2">
                        <i className={cx('size-2 rounded-sm', VIEWS)} /> {fmt.format(d.views)} lượt xem
                      </p>
                      <p className="flex items-center gap-2">
                        <i className={cx('size-2 rounded-sm', VISITORS)} /> {fmt.format(d.visitors)} khách
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 flex" aria-hidden="true">
              {data.map((d, i) => (
                <span key={d.key} className="relative h-4 min-w-0 flex-1">
                  {(data.length - 1 - i) % every === 0 && (
                    <span className="absolute left-1/2 -translate-x-1/2 text-[11px] whitespace-nowrap text-gray-400">{d.label}</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer text-sm text-gray-500">Xem dạng bảng</summary>
        <div className="relative mt-3 max-h-72 overflow-auto">
          <table className="w-full text-sm tabular-nums">
            <thead className="text-left text-xs text-gray-500">
              <tr>
                <th className="py-2 font-medium">Thời gian</th>
                <th className="py-2 text-right font-medium">Lượt xem</th>
                <th className="py-2 text-right font-medium">Khách</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-white/5">
              {[...data].reverse().map((d) => (
                <tr key={d.key}>
                  <td className="py-2">{d.full}</td>
                  <td className="py-2 text-right">{fmt.format(d.views)}</td>
                  <td className="py-2 text-right">{fmt.format(d.visitors)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}
