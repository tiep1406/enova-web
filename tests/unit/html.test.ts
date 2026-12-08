import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { esc, jsonLdScript, safeUrl } from '@/shared/html/escape'
import { cleanDescription, cleanHtml } from '@/shared/html/sanitize'

describe('thoát ký tự HTML', () => {
  it('thoát mọi ký tự có thể phá cấu trúc thẻ', () => {
    assert.equal(esc(`<a href="x" title='y'>&</a>`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;')
  })

  it('chỉ cho phép đường dẫn an toàn', () => {
    assert.equal(safeUrl('/lien-he'), '/lien-he')
    assert.equal(safeUrl('https://example.com'), 'https://example.com')
    for (const bad of ['javascript:alert(1)', '//evil.test', 'data:text/html,x', '']) assert.equal(safeUrl(bad), '/')
  })

  it('JSON-LD không thể đóng thẻ script', () => {
    assert.ok(!jsonLdScript({ name: '</script><script>alert(1)</script>' }).slice(35, -9).includes('<'))
  })
})

describe('lọc HTML người dùng nhập', () => {
  const dirty =
    '<p onclick="x()">chữ<script>alert(1)</script><a href="javascript:alert(1)">a</a><iframe src="https://evil.test"></iframe></p>'

  it('bỏ mã chạy được', () => {
    for (const clean of [cleanHtml(dirty), cleanDescription(dirty)]) assert.doesNotMatch(clean, /script|onclick|javascript:|evil\.test/)
  })

  it('chỉ giữ style do nút định dạng tạo ra (data-fmt)', () => {
    const out = cleanDescription('<span data-fmt="" style="color: #c62828; position: fixed">a</span><span style="color: red">b</span>')
    assert.match(out, /color:\s*#c62828/)
    assert.doesNotMatch(out, /position|red/)
  })
})
