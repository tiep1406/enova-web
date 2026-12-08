import assert from 'node:assert/strict'
import fs from 'node:fs'
import { describe, it } from 'node:test'

import { DEFAULT_MENU, desktopMenu, normalizeMenu, visibleMenu } from '@/modules/appearance/menu'
import { DEFAULT_THEME, luminance, recolorer, themeCss } from '@/modules/appearance/theme'
import { mediaUrlVariants } from '@/modules/media/media-usage'
import { decodeBlock, encodeBlock, BLOCK_TAG, blockAttr } from '@/modules/page-builder/blocks/codec'
import { normalizeHome, splitSections } from '@/modules/page-builder/blocks/model'

describe('menu', () => {
  it('menu mặc định hợp lệ', () => assert.equal(normalizeMenu(DEFAULT_MENU).length, DEFAULT_MENU.length))
  it('từ chối đường dẫn nguy hiểm', () => assert.throws(() => normalizeMenu([{ label: 'x', href: 'javascript:alert(1)' }])))
  it('tự ẩn mục trỏ tới danh mục không còn tồn tại', () => {
    const menu = visibleMenu(
      [
        { label: 'A', href: '/danh-muc/da-xoa' },
        { label: 'B', href: '/lien-he' },
      ],
      new Set(),
    )
    assert.deepEqual(
      menu.map((m) => m.label),
      ['B'],
    )
  })
  it('thoát tên mục khi dựng HTML', () => assert.match(desktopMenu([{ label: '<b>', href: '/' }], '/'), /&lt;b&gt;/))
})

describe('giao diện', () => {
  const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

  it('đổi màu nhưng giữ nguyên độ tương phản', () => {
    const dark: [number, number, number] = [4, 40, 30]
    const light: [number, number, number] = [214, 242, 230]
    for (const primary of ['#1157a8', '#9b2226', '#ffe600']) {
      const swap = recolorer({ primary, accent: DEFAULT_THEME.accent })
      assert.ok(
        Math.abs(contrast(luminance(swap(dark)), luminance(swap(light))) - contrast(luminance(dark), luminance(light))) < 0.3,
        primary,
      )
    }
  })

  it('giao diện mặc định không đổi CSS', () => {
    const css = 'a{color:#0f7a58;font-size:14px}'
    assert.equal(themeCss(css, DEFAULT_THEME), css)
  })
})

describe('khối trang', () => {
  it('mã hóa rồi đọc lại khối giữ nguyên dữ liệu, kể cả ký tự đặc biệt', () => {
    const block = normalizeHome([{ id: 'a', type: 'about', title: 'A "b" & <c>', text: 't', image: '/assets/x.png' }])[0]
    const html = encodeBlock(block as any)
    const [match] = [...html.matchAll(BLOCK_TAG)]
    assert.deepEqual(decodeBlock(blockAttr(match[1])!), block)
  })

  it('tách trang rồi ghép lại đúng nguyên bản', () => {
    const { pages } = JSON.parse(fs.readFileSync('seed/data.json', 'utf8'))
    for (const page of pages) {
      const r = splitSections(page.body)
      const rebuilt =
        r.before +
        r.sections
          .filter((s) => s.outside)
          .map((s) => s.html)
          .join('') +
        r.mainOpen +
        r.sections
          .filter((s) => !s.outside)
          .map((s) => s.html)
          .join('') +
        r.after
      assert.equal(rebuilt, page.body, page.path)
    }
  })
})

describe('bảo vệ ảnh đang dùng', () => {
  it('tìm theo cả tên đã mã hóa và ảnh thu nhỏ', () => {
    const variants = mediaUrlVariants({ filename: 'a+b.webp', sizes: { thumb: { filename: 'a+b-400.webp' } } })
    assert.ok(variants.includes('/api/media/file/a%2Bb.webp'))
    assert.ok(variants.includes('/api/media/file/a+b-400.webp'))
  })
})
