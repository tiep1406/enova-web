'use client'
import { iconBtn } from '@/admin/components/editorKit'
import { Icon } from '@/admin/components/icons'
import { btn, card, cx } from '@/admin/components/ui'
import { PHASES } from '@/modules/calculator/settings'
import { NumberCell, TextCell, cellClass } from './cells'

export type Column = { key: string; title: string; type: 'text' | 'number' | 'percent' | 'phase'; width: string }

/** Bảng thiết bị: mỗi dòng một model. */
export function DeviceGrid({
  title,
  hint,
  columns,
  list,
  original,
  onChange,
  onRemove,
  blank,
  priceKey,
}: {
  title: string
  hint?: string
  columns: Column[]
  list: any[]
  original: any[]
  onChange: (index: number, key: string, value: unknown) => void
  onRemove: (index: number) => void
  blank: () => void
  priceKey?: { key: string; apply: (text: string) => void }
}) {
  return (
    <section className={cx(card, 'p-4')} data-grid={title}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h3 className="me-auto text-sm font-semibold text-gray-800 dark:text-white/90">{title}</h3>
        {priceKey && (
          <button
            type="button"
            className={cx(btn.outline, '!py-1.5 !text-xs')}
            onClick={() => {
              const answer = window.prompt(
                `Tăng hoặc giảm giá nhập của TẤT CẢ dòng trong bảng “${title}”.\nGõ ví dụ: +5%  hoặc  -3%  hoặc  *1,02`,
                '+5%',
              )
              if (answer) priceKey.apply(answer)
            }}
          >
            Tăng/giảm giá cả bảng
          </button>
        )}
        <button type="button" className={cx(btn.outline, '!py-1.5 !text-xs')} onClick={blank}>
          <Icon name="plus" className="size-4" /> Thêm dòng
        </button>
      </div>
      {hint && <p className="mb-2 text-xs text-gray-500">{hint}</p>}
      <div className="overflow-x-auto">
        <table className="text-sm">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className="px-1 pb-2 text-start text-xs font-medium whitespace-nowrap text-gray-500">
                  {c.title}
                </th>
              ))}
              <th>
                <span className="sr-only">Xóa</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {list.map((row, i) => {
              const before = original.find((o) => o.model === row.model)
              return (
                <tr key={i} className="align-top">
                  {columns.map((c) => (
                    <td key={c.key} className="p-1" style={{ minWidth: c.width }}>
                      {c.type === 'text' ? (
                        <TextCell value={row[c.key]} name={`${title} ${i + 1}: ${c.title}`} onChange={(v) => onChange(i, c.key, v)} />
                      ) : c.type === 'phase' ? (
                        <select
                          className={cx(cellClass, 'border-gray-300 dark:border-gray-700')}
                          value={row[c.key]}
                          aria-label={`${title} ${i + 1}: ${c.title}`}
                          onChange={(e) => onChange(i, c.key, e.target.value)}
                        >
                          {PHASES.map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </select>
                      ) : (
                        <NumberCell
                          value={row[c.key]}
                          original={before?.[c.key]}
                          percent={c.type === 'percent'}
                          name={`${title} ${row.model || i + 1}: ${c.title}`}
                          onChange={(v) => onChange(i, c.key, v)}
                        />
                      )}
                    </td>
                  ))}
                  <td className="p-1">
                    <button
                      type="button"
                      className={cx(iconBtn, 'text-red-600')}
                      onClick={() => onRemove(i)}
                      aria-label={`${title} ${row.model}: xóa dòng`}
                    >
                      <Icon name="trash" />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
