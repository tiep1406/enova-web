'use client'
/** Bảng combo tính thử bằng số đang sửa, kèm cách tính giá của một dòng. */
import { card, cx } from '@/admin/components/ui'
import type { Breakdown, ComboKey, PreviewRow } from '@/modules/calculator/actions'
import { money, show } from './cells'

export const COMBOS: [ComboKey, string][] = [
  ['hybrid', 'Tiêu chuẩn – có pin'],
  ['premium', 'Cao cấp – có pin'],
  ['nobat', 'Tiêu chuẩn – lắp pin sau'],
]
export const CELLS = [
  ['kwp', 'Công suất'],
  ['battery', 'Pin lưu trữ'],
  ['inverter', 'Biến tần'],
  ['price', 'Giá trọn gói (triệu đ)'],
  ['save', 'Tiết kiệm/tháng'],
  ['payback', 'Hoàn vốn'],
] as const

type Props = {
  rows: PreviewRow[]
  detail: Breakdown | null
  combo: ComboKey
  onCombo: (key: ComboKey) => void
  focusBill: number
  onFocusBill: (bill: number) => void
  loading: boolean
  invalid: string
}

export function ComboPreview({ rows, detail, combo, onCombo: setCombo, focusBill, onFocusBill: setFocusBill, loading, invalid }: Props) {
  const focus = rows.find((r) => r.bill === focusBill) || rows[0]
  return (
    <section className={cx(card, 'p-4')} data-preview>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h3 className="me-auto text-sm font-semibold text-gray-800 dark:text-white/90">
          Bảng combo tính thử {loading && <span className="font-normal text-gray-400">– đang tính…</span>}
        </h3>
        {COMBOS.map(([key, text]) => (
          <button
            key={key}
            type="button"
            aria-pressed={combo === key}
            className={cx(
              'rounded-lg border px-3 py-1.5 text-xs font-medium',
              combo === key
                ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300'
                : 'border-gray-300 text-gray-600 dark:border-gray-700 dark:text-gray-300',
            )}
            onClick={() => setCombo(key)}
          >
            {text}
          </button>
        ))}
      </div>
      {invalid && (
        <p
          role="alert"
          data-invalid
          className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/15 dark:text-red-300"
        >
          {invalid} Bảng bên dưới là kết quả trước khi có lỗi này.
        </p>
      )}
      <p className="mb-2 text-xs text-gray-500">
        Giống bảng trên web (Hà Nội, mái tôn). Ô vàng là kết quả đổi so với giá đang chạy, số cũ ghi bên dưới. Bấm vào một dòng để xem cách
        tính giá.
      </p>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-800">
              {['Tiền điện/tháng', ...CELLS.map((c) => c[1])].map((t) => (
                <th key={t} className="px-3 py-2 text-start text-xs font-medium whitespace-nowrap text-gray-500">
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.bill}
                data-bill={r.bill}
                className={cx(
                  'cursor-pointer border-b border-gray-100 align-top dark:border-white/5',
                  focus?.bill === r.bill && 'outline-2 -outline-offset-2 outline-brand-300',
                )}
                onClick={() => setFocusBill(r.bill)}
              >
                <th scope="row" className="px-3 py-2 text-start font-semibold whitespace-nowrap text-gray-800 dark:text-white/90">
                  <button type="button">{money(r.bill)}</button>
                </th>
                {CELLS.map(([key]) => {
                  const now = r.cells[combo][key]
                  const old = r.old?.[combo][key]
                  const diff = old !== now
                  return (
                    <td
                      key={key}
                      data-cell={key}
                      data-changed={diff || undefined}
                      className={cx(
                        'px-3 py-2 whitespace-nowrap text-gray-700 dark:text-gray-300',
                        diff && 'bg-amber-100 dark:bg-amber-500/20',
                        key === 'price' && 'font-semibold',
                      )}
                    >
                      {now}
                      {key === 'kwp' && <span className="block text-xs text-gray-400">{r.cells[combo].panels}</span>}
                      {diff && (
                        <span className="block text-xs font-normal text-gray-500">
                          {old === undefined ? (
                            'mức mới'
                          ) : (
                            <>
                              cũ: <s>{old}</s>
                            </>
                          )}
                        </span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detail && focus && (
        <details className="mt-4 rounded-xl border border-gray-200 p-3 dark:border-gray-800" data-breakdown>
          <summary className="cursor-pointer text-sm font-semibold text-gray-800 dark:text-white/90">
            Cách tính giá mức {money(focus.bill)} ({COMBOS.find((c) => c[0] === combo)?.[1]})
          </summary>
          <p className="mt-2 text-xs text-gray-500">
            Đơn giá bán = giá nhập × hệ số lời, làm tròn đến 100đ. Thành tiền = số lượng × đơn giá bán.
          </p>
          <div className="mt-2 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr>
                  {['Hạng mục', 'Số lượng', 'Đơn giá bán', 'Thành tiền'].map((t, i) => (
                    <th key={t} className={cx('px-3 py-1.5 text-xs font-medium text-gray-500', i ? 'text-end' : 'text-start')}>
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-gray-700 dark:text-gray-300">
                {detail.lines.map((l) => (
                  <tr key={l.name} className="border-t border-gray-100 dark:border-white/5">
                    <td className="px-3 py-1.5">{l.name}</td>
                    <td className="px-3 py-1.5 text-end">{show(l.qty, 2)}</td>
                    <td className="px-3 py-1.5 text-end">{money(l.unit)}</td>
                    <td className="px-3 py-1.5 text-end">{money(l.amount)}</td>
                  </tr>
                ))}
                {(
                  [
                    ['Cộng trước VAT', detail.pre],
                    ['VAT', detail.vat],
                    ['Giá trọn gói', detail.total],
                  ] as const
                ).map(([t, v]) => (
                  <tr key={t} className="border-t border-gray-200 font-semibold dark:border-gray-700">
                    <td className="px-3 py-1.5" colSpan={3}>
                      {t}
                    </td>
                    <td className="px-3 py-1.5 text-end">{money(v)}</td>
                  </tr>
                ))}
                <tr>
                  <td className="px-3 py-1.5 text-gray-500" colSpan={3}>
                    Khoảng giá hiện cho khách
                  </td>
                  <td className="px-3 py-1.5 text-end whitespace-nowrap">
                    {money(detail.low)} – {money(detail.high)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  )
}
