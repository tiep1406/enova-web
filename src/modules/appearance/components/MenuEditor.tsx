'use client'
import { useEffect, useRef, useState, useTransition } from 'react'
import { DEFAULT_MENU, MAX_CHILDREN, MAX_ITEMS, categorySlug, type MenuItem, type MenuLink } from '@/modules/appearance/menu'
import { saveMenuAction } from '@/modules/appearance/actions'
import type { ActionState } from '@/shared/actions'
import { Icon } from '@/admin/components/icons'
import { btn, card, checkbox, cx, input } from '@/admin/components/ui'

type Row = MenuLink & { key: number }
type Item = Row & { mobileOnly?: boolean; children: Row[] }
export type LinkSuggestion = { href: string; label: string }

let nextKey = 1
const withKeys = (items: MenuItem[]): Item[] =>
  items.map((i) => ({ ...i, key: nextKey++, children: (i.children || []).map((c) => ({ ...c, key: nextKey++ })) }))
const move = <T,>(list: T[], index: number, step: number) => {
  const copy = [...list]
  const target = index + step
  if (target < 0 || target >= copy.length) return list
  ;[copy[index], copy[target]] = [copy[target], copy[index]]
  return copy
}

const iconBtn =
  'inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5'

type LineProps = {
  row: Row
  name: string
  first: boolean
  last: boolean
  broken: boolean
  onChange: (patch: Partial<Row>) => void
  onMove: (step: number) => void
  onRemove: () => void
}

function Line({ row, name, first, last, broken, onChange, onMove, onRemove }: LineProps) {
  return (
    <div>
      <div className={cx('flex flex-wrap items-center gap-2', row.hidden && 'opacity-55')}>
        <input
          className={cx(input, 'min-w-40 flex-1')}
          value={row.label}
          maxLength={60}
          placeholder="Tên hiển thị"
          aria-label={`${name}: tên`}
          onChange={(e) => onChange({ label: e.target.value })}
        />
        <input
          className={cx(input, 'min-w-48 flex-[1.4] font-mono text-xs')}
          value={row.href}
          maxLength={300}
          list="menu-links"
          placeholder="Đường dẫn, ví dụ /lien-he"
          aria-label={`${name}: đường dẫn`}
          onChange={(e) => onChange({ href: e.target.value })}
        />
        <div className="flex gap-1.5">
          <button
            type="button"
            className={iconBtn}
            disabled={first}
            onClick={() => onMove(-1)}
            title="Đưa lên"
            aria-label={`${name}: đưa lên`}
          >
            ↑
          </button>
          <button
            type="button"
            className={iconBtn}
            disabled={last}
            onClick={() => onMove(1)}
            title="Đưa xuống"
            aria-label={`${name}: đưa xuống`}
          >
            ↓
          </button>
          <button
            type="button"
            className={cx(iconBtn, row.hidden && 'bg-gray-100 dark:bg-white/10')}
            onClick={() => onChange({ hidden: !row.hidden })}
            title={row.hidden ? 'Đang ẩn – bấm để hiện' : 'Đang hiện – bấm để ẩn'}
            aria-pressed={Boolean(row.hidden)}
            aria-label={`${name}: ẩn`}
          >
            <Icon name="eye" />
          </button>
          <button
            type="button"
            className={cx(iconBtn, 'text-red-600 dark:text-red-400')}
            onClick={onRemove}
            title="Xóa"
            aria-label={`${name}: xóa`}
          >
            <Icon name="trash" />
          </button>
        </div>
      </div>
      {row.hidden && <p className="mt-1 text-xs text-gray-500">Đang ẩn trên website.</p>}
      {broken && !row.hidden && (
        <p className="mt-1 text-xs text-orange-600 dark:text-orange-300">
          Danh mục này đã bị xóa hoặc đang ẩn, nên mục menu đang tự ẩn trên website.
        </p>
      )}
    </div>
  )
}

export function MenuEditor({ initial, links, categories }: { initial: MenuItem[]; links: LinkSuggestion[]; categories: string[] }) {
  const [items, setItems] = useState(() => withKeys(initial))
  const [dirty, setDirty] = useState(false)
  const [state, setState] = useState<ActionState>({})
  const [pending, start] = useTransition()
  const alertRef = useRef<HTMLDivElement>(null)
  const live = new Set(categories)
  const broken = (href: string) => {
    const slug = categorySlug(href.trim())
    return Boolean(slug) && !live.has(slug!)
  }
  const brokenCount = items.reduce((n, i) => n + [i, ...i.children].filter((l) => !l.hidden && broken(l.href)).length, 0)

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => {
    if (state.ok || state.error) alertRef.current?.scrollIntoView({ block: 'nearest' })
  }, [state])

  const change = (next: Item[]) => {
    setItems(next)
    setDirty(true)
  }
  const patch = (index: number, value: Partial<Item>) => change(items.map((item, i) => (i === index ? { ...item, ...value } : item)))
  const removeItem = (index: number) => {
    const item = items[index]
    const extra = item.children.length ? ` cùng ${item.children.length} mục con` : ''
    if (window.confirm(`Xóa mục “${item.label || 'chưa đặt tên'}”${extra}? Chỉ có hiệu lực sau khi bấm Lưu menu.`))
      change(items.filter((_, i) => i !== index))
  }
  const save = () => {
    setState({}) // xóa thông báo của lần lưu trước
    start(async () => {
      const result = await saveMenuAction(
        items.map(({ key: _, children, ...item }) => ({ ...item, children: children.map(({ key: __, ...c }) => c) })),
      )
      setState(result)
      if (result.ok) setDirty(false)
    })
  }

  return (
    <div className="max-w-5xl space-y-4">
      <datalist id="menu-links">
        {links.map((l) => (
          <option key={l.href} value={l.href}>
            {l.label}
          </option>
        ))}
      </datalist>

      <div ref={alertRef} className="scroll-mt-28" aria-live="polite">
        {state.error && (
          <p
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-400"
          >
            {state.error}
          </p>
        )}
        {state.ok && !dirty && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-500"
          >
            <Icon name="check" /> {state.ok}
          </p>
        )}
      </div>
      {brokenCount > 0 && (
        <p className="rounded-xl border border-orange-300 bg-orange-50 px-4 py-3 text-sm text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300">
          Có {brokenCount} mục trỏ tới danh mục không còn hiển thị. Website đang tự ẩn các mục này. Bạn có thể xóa chúng hoặc đổi đường dẫn.
        </p>
      )}

      {items.map((item, i) => (
        <section key={item.key} data-menu-item className={cx(card, 'space-y-3 p-4 md:p-5')}>
          <Line
            row={item}
            name={`Mục ${i + 1}`}
            first={i === 0}
            last={i === items.length - 1}
            broken={broken(item.href)}
            onChange={(v) => patch(i, v)}
            onMove={(step) => change(move(items, i, step))}
            onRemove={() => removeItem(i)}
          />
          <div className="space-y-3 border-s-2 border-gray-100 ps-3 md:ps-6 dark:border-white/10">
            {item.children.map((child, j) => (
              <Line
                key={child.key}
                row={child}
                name={`Mục ${i + 1}.${j + 1}`}
                first={j === 0}
                last={j === item.children.length - 1}
                broken={broken(child.href)}
                onChange={(v) => patch(i, { children: item.children.map((c, k) => (k === j ? { ...c, ...v } : c)) })}
                onMove={(step) => patch(i, { children: move(item.children, j, step) })}
                onRemove={() => patch(i, { children: item.children.filter((_, k) => k !== j) })}
              />
            ))}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 py-1 text-sm font-medium text-brand-500 disabled:opacity-40 dark:text-brand-300"
                disabled={item.children.length >= MAX_CHILDREN}
                onClick={() => patch(i, { children: [...item.children, { key: nextKey++, label: '', href: '' }] })}
              >
                <Icon name="plus" className="size-4" /> Thêm mục con
              </button>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <input
                  type="checkbox"
                  className={checkbox}
                  checked={Boolean(item.mobileOnly)}
                  onChange={(e) => patch(i, { mobileOnly: e.target.checked })}
                />{' '}
                Chỉ hiện trên điện thoại
              </label>
            </div>
          </div>
        </section>
      ))}

      <div className={cx(card, 'sticky bottom-3 flex flex-wrap items-center gap-2 bg-white p-4 dark:bg-gray-900')}>
        <button type="button" className={btn.primary} disabled={pending || !dirty} onClick={save}>
          {pending ? 'Đang lưu…' : 'Lưu menu'}
        </button>
        <button
          type="button"
          className={btn.outline}
          disabled={items.length >= MAX_ITEMS}
          onClick={() => change([...items, { key: nextKey++, label: '', href: '', children: [] }])}
        >
          <Icon name="plus" /> Thêm mục menu
        </button>
        <a href="/" target="_blank" rel="noreferrer" className={cx(btn.outline, 'max-sm:hidden')}>
          <Icon name="external" /> Xem trên web
        </a>
        <button
          type="button"
          className={cx(btn.outline, 'max-sm:hidden sm:ml-auto')}
          onClick={() =>
            window.confirm('Đưa các ô về menu mặc định? Chỉ có hiệu lực sau khi bấm Lưu menu.') && change(withKeys(DEFAULT_MENU))
          }
        >
          Khôi phục mặc định
        </button>
        {dirty && <span className="w-full text-xs text-orange-600 dark:text-orange-300">Có thay đổi chưa lưu.</span>}
      </div>
    </div>
  )
}
