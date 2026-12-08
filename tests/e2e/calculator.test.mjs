/** Bảng giá công cụ tính: xem trước khi sửa, áp dụng, quay về số cũ. */
import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'

import { BASE, api, html, openBrowser } from './helpers.mjs'

const MARKUP = 'Hệ số lời (giá bán = giá nhập × hệ số)'

describe('bảng giá công cụ tính', () => {
  let browser, admin, original

  before(async () => {
    browser = await openBrowser()
    original = (await api('/api/globals/calc?depth=0')).data ?? null
    admin = await browser.adminPage()
    await admin.goto(`${BASE}/admin/bang-gia`, { waitUntil: 'networkidle' })
    await admin.locator('[data-preview] tbody tr[data-bill]').first().waitFor()
  })

  after(async () => {
    await api('/api/globals/calc', { method: 'POST', body: { data: original } })
    await browser.close()
  })

  const table = async () => (await html('/cong-cu/tinh-tiet-kiem-dien')).split('id="bang-combo"')[1].split('<script')[0]
  const calm = async () => {
    await admin.waitForTimeout(700)
    await admin.locator('[data-preview] h3:has-text("đang tính")').waitFor({ state: 'detached' })
  }

  it('gõ công thức: xem trước tô ô thay đổi, web chưa đổi; áp dụng thì web đổi', async () => {
    const before = await table()
    await admin.getByRole('tab', { name: 'Giá bán & bảng combo' }).click()
    const cell = admin.getByLabel(MARKUP, { exact: true })
    await cell.fill('*1,05')
    await cell.press('Enter')
    await calm()
    assert.ok((await admin.locator('[data-preview] td[data-changed]').count()) > 0)
    assert.equal(await table(), before)

    await admin.getByRole('button', { name: 'Áp dụng lên web' }).click()
    await admin.getByText('Đã áp dụng').waitFor()
    assert.notEqual(await table(), before)
  })

  it('không cho áp dụng số liệu vô lý', async () => {
    const cell = admin.getByLabel(MARKUP, { exact: true })
    await cell.fill('0,5')
    await cell.press('Enter')
    await calm()
    await admin.locator('[data-invalid]').waitFor()
    assert.ok(await admin.getByRole('button', { name: 'Áp dụng lên web' }).isDisabled())
  })
})
