'use client'
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react'
import { FONTS, fontStack } from '@/shared/html/rich-style'
import { DEFAULT_LOGO, DEFAULT_THEME, TEXT_SCALES, recolorText, type Theme } from '@/modules/appearance/theme'
import { saveThemeAction } from '@/modules/appearance/actions'
import { ImageInput } from '@/admin/components/ImageInput'
import { useSaver } from '@/admin/components/editorKit'
import { Icon } from '@/admin/components/icons'
import { btn, card, cx, input, label } from '@/admin/components/ui'

const PRESETS = [
  { name: 'Xanh lá (mặc định)', primary: '#0f7a58', accent: '#f3bf53' },
  { name: 'Xanh dương', primary: '#1157a8', accent: '#f3bf53' },
  { name: 'Đỏ đô', primary: '#9b2226', accent: '#f3bf53' },
  { name: 'Tím than', primary: '#3d3a8c', accent: '#f3bf53' },
  { name: 'Xanh ngọc, cam', primary: '#0b7285', accent: '#ff9f1c' },
]

function Color({ title, value, onChange }: { title: string; value: string; onChange: (v: string) => void }) {
  const valid = /^#[0-9a-f]{6}$/i.test(value)
  return (
    <div>
      <span className={label}>{title}</span>
      <div className="flex gap-2">
        <input
          type="color"
          value={valid ? value : '#000000'}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-lg"
          aria-label={`${title}: bảng màu`}
        />
        <input
          className={cx(input, 'font-mono')}
          value={value}
          maxLength={7}
          onChange={(e) => onChange(e.target.value.trim())}
          aria-label={`${title}: mã màu`}
        />
      </div>
    </div>
  )
}

export function ThemeForm({ initial }: { initial: Theme }) {
  const [theme, setTheme] = useState(initial)
  const { dirty, setDirty, pending, run, alerts } = useSaver()
  const set = (value: Partial<Theme>) => {
    setTheme((t) => ({ ...t, ...value }))
    setDirty(true)
  }
  const valid = (v: string) => /^#[0-9a-f]{6}$/i.test(v)
  const colors = {
    primary: valid(theme.primary) ? theme.primary.toLowerCase() : DEFAULT_THEME.primary,
    accent: valid(theme.accent) ? theme.accent.toLowerCase() : DEFAULT_THEME.accent,
  }
  // Xem trước đúng cách website sẽ tô màu.
  const paint = (c: string) => recolorText(c, colors)
  const scale = theme.textScale / 100

  return (
    <div className="max-w-5xl space-y-4">
      {alerts}
      <section className={cx(card, 'grid gap-5 p-5 md:grid-cols-2 md:p-6')}>
        <ImageInput
          title="Logo"
          value={theme.logo}
          fallback={DEFAULT_LOGO}
          onChange={(logo) => set({ logo })}
          clearable
          hint="Nên dùng ảnh PNG hoặc WebP tỉ lệ ngang khoảng 2,6 : 1, nét ở chiều cao từ 140px. “Bỏ ảnh” để quay về logo mặc định."
        />
        <div className="space-y-4">
          <label className="block">
            <span className={label}>Dòng chữ trên cùng – bên trái</span>
            <input
              className={input}
              value={theme.topbarLeft}
              maxLength={80}
              onChange={(e) => set({ topbarLeft: e.target.value })}
              aria-label="Dòng trên cùng bên trái"
            />
          </label>
          <label className="block">
            <span className={label}>Dòng chữ trên cùng – bên phải</span>
            <input
              className={input}
              value={theme.topbarRight}
              maxLength={80}
              onChange={(e) => set({ topbarRight: e.target.value })}
              aria-label="Dòng trên cùng bên phải"
            />
          </label>
          <p className="text-xs text-gray-500">
            Để trống để ẩn. Hotline, địa chỉ và giờ làm việc sửa ở{' '}
            <a className="text-brand-500 underline" href="/admin/cai-dat">
              Thông tin chung
            </a>
            .
          </p>
        </div>
      </section>

      <section className={cx(card, 'space-y-5 p-5 md:p-6')}>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              className={cx(btn.outline, colors.primary === p.primary && colors.accent === p.accent && 'ring-2 ring-brand-500')}
              onClick={() => set({ primary: p.primary, accent: p.accent })}
            >
              <span className="size-4 rounded-full" style={{ background: p.primary }} />
              <span className="size-4 rounded-full" style={{ background: p.accent }} /> {p.name}
            </button>
          ))}
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <Color title="Màu chủ đạo" value={theme.primary} onChange={(primary) => set({ primary })} />
          <Color title="Màu nhấn (nút và điểm nổi bật)" value={theme.accent} onChange={(accent) => set({ accent })} />
          {(
            [
              ['bodyFont', 'Phông chữ nội dung'],
              ['headingFont', 'Phông chữ tiêu đề'],
            ] as const
          ).map(([key, title]) => (
            <label key={key} className="block">
              <span className={label}>{title}</span>
              <select className={input} value={theme[key]} onChange={(e) => set({ [key]: e.target.value })} aria-label={title}>
                {FONTS.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label className="block">
            <span className={label}>Cỡ chữ toàn website</span>
            <select
              className={input}
              value={theme.textScale}
              onChange={(e) => set({ textScale: Number(e.target.value) })}
              aria-label="Cỡ chữ toàn website"
            >
              {TEXT_SCALES.map((s) => (
                <option key={s} value={s}>
                  {s}%{s === 100 ? ' (mặc định)' : ''}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-xs text-gray-500">
          Website tự giữ độ đậm nhạt của từng màu để chữ luôn đọc được. Vì vậy chọn màu rất sáng thì các mảng tối vẫn tối theo sắc đó.
        </p>

        <div data-preview className="overflow-hidden rounded-xl border border-gray-200" style={{ fontFamily: fontStack(theme.bodyFont) }}>
          <div className="px-5 py-5" style={{ background: paint('#04281e') }}>
            <p className="font-semibold" style={{ color: paint('#f3bf53'), fontSize: 13 * scale }}>
              XEM TRƯỚC MÀU VÀ CHỮ
            </p>
            <p className="font-bold text-white" style={{ fontFamily: fontStack(theme.headingFont), fontSize: 26 * scale }}>
              Năng lượng xanh, giá trị bền vững
            </p>
            <span
              className="mt-3 inline-block rounded-full px-5 py-2 font-bold"
              style={{ background: paint('#f3bf53'), color: paint('#04281e'), fontSize: 14 * scale }}
            >
              Nhận tư vấn →
            </span>
          </div>
          <div className="bg-white px-5 py-5">
            <p className="font-bold" style={{ color: paint('#04281e'), fontFamily: fontStack(theme.headingFont), fontSize: 20 * scale }}>
              Tiêu đề phần nội dung
            </p>
            <p style={{ color: '#334155', fontSize: 15 * scale }}>Đoạn văn mẫu: tư vấn, thiết kế và thi công hệ thống điện mặt trời.</p>
            <span
              className="mt-3 inline-block rounded-lg px-4 py-2 font-semibold text-white"
              style={{ background: paint('#0f7a58'), fontSize: 14 * scale }}
            >
              Nút chủ đạo
            </span>
          </div>
        </div>
      </section>

      <div className={cx(card, 'sticky bottom-3 flex flex-wrap items-center gap-2 bg-white p-4 dark:bg-gray-900')}>
        <button type="button" className={btn.primary} disabled={pending || !dirty} onClick={() => run(() => saveThemeAction(theme))}>
          {pending ? 'Đang lưu…' : 'Lưu giao diện'}
        </button>
        <a href="/" target="_blank" rel="noreferrer" className={cx(btn.outline, 'max-sm:hidden')}>
          <Icon name="external" /> Xem trên web
        </a>
        <button
          type="button"
          className={cx(btn.outline, 'sm:ml-auto')}
          disabled={pending}
          onClick={() =>
            window.confirm('Đưa toàn bộ giao diện về mặc định ngay?') &&
            run(
              () => saveThemeAction(null),
              () => setTheme(DEFAULT_THEME),
            )
          }
        >
          Khôi phục mặc định
        </button>
        {dirty && <span className="w-full text-xs text-orange-600 dark:text-orange-300">Có thay đổi chưa lưu.</span>}
      </div>
    </div>
  )
}
