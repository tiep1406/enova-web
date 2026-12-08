'use client'
import { useEffect, useState } from 'react'
// Form sửa nội dung các khối động.
import {
  MAX_BANNERS,
  MAX_PRODUCTS,
  MAX_SLIDES,
  type Banner,
  type HomeBlock,
  type ProductSource,
  type Slide,
} from '@/modules/page-builder/blocks/model'
import type { DynamicBlock } from '@/modules/page-builder/blocks/codec'
import { searchProductsAction, type ProductPick } from '@/modules/catalog/actions'
import type { Option } from '@/admin/resources'
import { ImageInput } from '@/admin/components/ImageInput'
import { iconBtn, move } from '@/admin/components/editorKit'
import { Icon } from '@/admin/components/icons'
import { btn, checkbox, cx, input, label, textarea } from '@/admin/components/ui'

const newId = () => 'b' + Math.random().toString(36).slice(2, 9)

function Text({
  title,
  value,
  onChange,
  placeholder,
  long,
  links,
  max,
}: {
  title: string
  value?: string
  onChange: (v: string) => void
  placeholder?: string
  long?: boolean
  links?: boolean
  max?: number
}) {
  const common = {
    className: long ? textarea : input,
    value: value || '',
    placeholder,
    maxLength: max,
    'aria-label': title,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
  }
  return (
    <label className="block">
      <span className={label}>{title}</span>
      {long ? <textarea {...common} rows={4} /> : <input {...common} list={links ? 'home-links' : undefined} />}
    </label>
  )
}

/** Danh sách slide hoặc banner: thêm, xóa, sắp xếp. */
function Items<T extends { image: string }>({
  items,
  onChange,
  max,
  noun,
  blank,
  children,
}: {
  items: T[]
  onChange: (items: T[]) => void
  max: number
  noun: string
  blank: T
  children: (item: T, set: (patch: Partial<T>) => void, name: string) => React.ReactNode
}) {
  return (
    <div className="space-y-3">
      {items.map((item, i) => {
        const name = `${noun} ${i + 1}`
        return (
          <div key={i} data-item className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
            <div className="mb-3 flex items-center gap-2">
              <strong className="me-auto text-sm text-gray-700 dark:text-gray-300">{name}</strong>
              <button
                type="button"
                className={iconBtn}
                disabled={i === 0}
                onClick={() => onChange(move(items, i, -1))}
                aria-label={`${name}: đưa lên`}
              >
                ↑
              </button>
              <button
                type="button"
                className={iconBtn}
                disabled={i === items.length - 1}
                onClick={() => onChange(move(items, i, 1))}
                aria-label={`${name}: đưa xuống`}
              >
                ↓
              </button>
              <button
                type="button"
                className={cx(iconBtn, 'text-red-600 dark:text-red-400')}
                onClick={() => window.confirm(`Xóa ${name.toLowerCase()}?`) && onChange(items.filter((_, k) => k !== i))}
                aria-label={`${name}: xóa`}
              >
                <Icon name="trash" />
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {children(item, (patch) => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x))), name)}
            </div>
          </div>
        )
      })}
      <button type="button" className={btn.outline} disabled={items.length >= max} onClick={() => onChange([...items, { ...blank }])}>
        <Icon name="plus" /> Thêm {noun.toLowerCase()}
      </button>
    </div>
  )
}

function ProductPicker({ ids, names, onChange }: { ids: number[]; names: Map<number, string>; onChange: (ids: number[]) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ProductPick[]>([])
  useEffect(() => {
    let live = true
    const timer = setTimeout(async () => {
      const found = await searchProductsAction(query)
      if (live) setResults(found)
    }, 300)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [query])
  return (
    <div className="space-y-2">
      {ids.map((id, i) => (
        <div
          key={id}
          className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-1.5 text-sm text-gray-700 dark:bg-white/5 dark:text-gray-300"
        >
          <span className="me-auto">
            {i + 1}. {names.get(id) || `Sản phẩm #${id} (đã ẩn hoặc xóa)`}
          </span>
          <button type="button" className={iconBtn} disabled={i === 0} onClick={() => onChange(move(ids, i, -1))} aria-label="Đưa lên">
            ↑
          </button>
          <button
            type="button"
            className={iconBtn}
            onClick={() => onChange(ids.filter((x) => x !== id))}
            aria-label={`Bỏ ${names.get(id)}`}
          >
            ×
          </button>
        </div>
      ))}
      <input
        className={input}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Gõ tên hoặc hãng để tìm sản phẩm…"
        aria-label="Tìm sản phẩm"
      />
      {results.length > 0 && (
        <div className="max-h-56 overflow-y-auto rounded-xl border border-gray-200 p-1 dark:border-gray-800">
          {results
            .filter((r) => !ids.includes(r.id))
            .map((r) => (
              <button
                key={r.id}
                type="button"
                disabled={ids.length >= MAX_PRODUCTS}
                className="block w-full rounded-lg px-3 py-2 text-start text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:text-gray-300 dark:hover:bg-white/5"
                onClick={() => {
                  names.set(r.id, r.name)
                  onChange([...ids, r.id])
                }}
              >
                + {r.name}
              </button>
            ))}
        </div>
      )}
    </div>
  )
}

export function BlockForm({
  block,
  set,
  categories,
  names,
}: {
  block: HomeBlock
  set: (patch: any) => void
  categories: Option[]
  names: Map<number, string>
}) {
  if (block.type === 'slider')
    return (
      <div className="space-y-4">
        <label className="block max-w-xs">
          <span className={label}>Tự chuyển ảnh sau (giây, 0 = tắt)</span>
          <input
            className={input}
            type="number"
            min={0}
            max={30}
            value={block.seconds}
            onChange={(e) => set({ seconds: Number(e.target.value) })}
            aria-label="Số giây tự chuyển"
          />
        </label>
        <Items<Slide> items={block.slides} onChange={(slides) => set({ slides })} max={MAX_SLIDES} noun="Slide" blank={{ image: '' }}>
          {(s, change, name) => (
            <>
              <ImageInput
                title={`${name} – ảnh máy tính`}
                value={s.image}
                onChange={(image) => change({ image })}
                hint="Nên dùng ảnh ngang, khoảng 1600×640."
              />
              <ImageInput
                title={`${name} – ảnh điện thoại (không bắt buộc)`}
                value={s.mobileImage || ''}
                onChange={(mobileImage) => change({ mobileImage })}
                clearable
                hint="Ảnh đứng hoặc vuông. Bỏ trống sẽ dùng ảnh máy tính."
              />
              <Text title="Dòng nhỏ phía trên" value={s.eyebrow} onChange={(eyebrow) => change({ eyebrow })} max={80} />
              <Text title="Tiêu đề lớn" value={s.title} onChange={(title) => change({ title })} max={140} />
              <div className="md:col-span-2">
                <Text title="Mô tả" value={s.text} onChange={(text) => change({ text })} max={300} />
              </div>
              <Text
                title="Chữ trên nút"
                value={s.buttonText}
                onChange={(buttonText) => change({ buttonText })}
                placeholder="Xem ngay"
                max={40}
              />
              <Text title="Đường dẫn khi bấm" value={s.link} onChange={(link) => change({ link })} placeholder="/san-pham" links />
            </>
          )}
        </Items>
        <p className="text-xs text-gray-500">Ảnh đã có chữ sẵn thì để trống các ô chữ, banner sẽ hiện nguyên ảnh.</p>
      </div>
    )
  if (block.type === 'banners')
    return (
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Text title="Tiêu đề nhóm (không bắt buộc)" value={block.title} onChange={(title) => set({ title })} max={140} />
          <label className="block">
            <span className={label}>Số cột trên máy tính</span>
            <select className={input} value={block.columns} onChange={(e) => set({ columns: Number(e.target.value) })} aria-label="Số cột">
              {[2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n} cột
                </option>
              ))}
            </select>
          </label>
        </div>
        <Items<Banner> items={block.items} onChange={(items) => set({ items })} max={MAX_BANNERS} noun="Banner" blank={{ image: '' }}>
          {(b, change, name) => (
            <>
              <ImageInput title={`${name} – ảnh`} value={b.image} onChange={(image) => change({ image })} />
              <div className="space-y-3">
                <Text title="Dòng nhỏ" value={b.caption} onChange={(caption) => change({ caption })} max={80} />
                <Text title="Tiêu đề" value={b.title} onChange={(title) => change({ title })} max={100} />
              </div>
              <Text
                title="Chữ trên nút"
                value={b.buttonText}
                onChange={(buttonText) => change({ buttonText })}
                placeholder="Xem ngay"
                max={40}
              />
              <Text title="Đường dẫn khi bấm" value={b.link} onChange={(link) => change({ link })} placeholder="/danh-muc/…" links />
            </>
          )}
        </Items>
      </div>
    )
  if (block.type === 'products')
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <Text title="Tiêu đề khối" value={block.title} onChange={(title) => set({ title })} placeholder="Sản phẩm mới" max={140} />
        <label className="block">
          <span className={label}>Lấy sản phẩm theo</span>
          <select
            className={input}
            value={block.source}
            onChange={(e) => set({ source: e.target.value as ProductSource })}
            aria-label="Nguồn sản phẩm"
          >
            <option value="newest">Mới thêm gần đây</option>
            <option value="sale">Đang khuyến mãi</option>
            <option value="category">Một danh mục</option>
            <option value="manual">Tự chọn từng sản phẩm</option>
          </select>
        </label>
        {block.source === 'category' && (
          <label className="block">
            <span className={label}>Danh mục</span>
            <select
              className={input}
              value={block.categoryId || ''}
              onChange={(e) => set({ categoryId: Number(e.target.value) || undefined })}
              aria-label="Danh mục"
            >
              <option value="">— Chọn danh mục —</option>
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {block.source !== 'manual' && (
          <label className="block">
            <span className={label}>Số sản phẩm (2–{MAX_PRODUCTS})</span>
            <input
              className={input}
              type="number"
              min={2}
              max={MAX_PRODUCTS}
              value={block.limit}
              onChange={(e) => set({ limit: Number(e.target.value) })}
              aria-label="Số sản phẩm"
            />
          </label>
        )}
        <Text
          title="Chữ trên nút xem thêm (để trống để ẩn)"
          value={block.buttonText}
          onChange={(buttonText) => set({ buttonText })}
          max={40}
        />
        {block.source === 'manual' && (
          <div className="md:col-span-2">
            <ProductPicker ids={block.productIds} names={names} onChange={(productIds) => set({ productIds })} />
          </div>
        )}
      </div>
    )
  if (block.type === 'about')
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <ImageInput title="Ảnh" value={block.image} onChange={(image) => set({ image })} />
        <div className="space-y-3">
          <Text title="Tiêu đề" value={block.title} onChange={(title) => set({ title })} placeholder="Về chúng tôi" max={140} />
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input
              type="checkbox"
              className={checkbox}
              checked={Boolean(block.imageRight)}
              onChange={(e) => set({ imageRight: e.target.checked })}
            />{' '}
            Đặt ảnh bên phải
          </label>
        </div>
        <div className="md:col-span-2">
          <Text title="Nội dung (để một dòng trống giữa hai đoạn)" value={block.text} onChange={(text) => set({ text })} long max={2000} />
        </div>
        <Text title="Chữ trên nút" value={block.buttonText} onChange={(buttonText) => set({ buttonText })} max={40} />
        <Text title="Đường dẫn khi bấm" value={block.link} onChange={(link) => set({ link })} placeholder="/gioi-thieu" links />
      </div>
    )
  return null
}

export const blankBlock = (type: DynamicBlock['type']): DynamicBlock => {
  const id = newId()
  if (type === 'slider') return { id, type, seconds: 5, slides: [{ image: '' }] }
  if (type === 'banners') return { id, type, columns: 3, items: [{ image: '' }, { image: '' }, { image: '' }] }
  if (type === 'products') return { id, type, title: 'Sản phẩm mới', source: 'newest', productIds: [], limit: 8, buttonText: 'Xem tất cả' }
  return { id, type: 'about', title: 'Về chúng tôi', text: '', image: '' }
}
