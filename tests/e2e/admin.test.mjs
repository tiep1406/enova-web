/** Trang quản trị: ảnh sản phẩm, chặn xóa ảnh đang dùng, menu, phân quyền. */
import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'

import { BASE, RUN, api, html, openBrowser, png } from './helpers.mjs'

describe('trang quản trị', () => {
  let browser, admin, productId, originalMenu
  const editor = { email: `${RUN}@example.test`, password: `Mk-${RUN}-123456` }
  let editorId

  before(async () => {
    browser = await openBrowser()
    admin = await browser.adminPage()
    originalMenu = (await api('/api/globals/menu?depth=0')).items ?? null
    editorId = (await api('/api/users', { method: 'POST', body: { name: RUN, role: 'editor', ...editor } })).doc.id
  })

  after(async () => {
    if (productId) await api(`/api/products/${productId}`, { method: 'DELETE' })
    await api(`/api/media?where[filename][like]=${RUN}`, { method: 'DELETE' })
    await api('/api/globals/menu', { method: 'POST', body: { items: originalMenu } })
    await api(`/api/users/${editorId}`, { method: 'DELETE' })
    await browser.close()
  })

  const tiles = () => admin.locator('[data-photo]').evaluateAll((els) => els.map((e) => Number(e.dataset.photo)))
  const photosOf = async () => {
    const doc = await api(`/api/products/${productId}?depth=0`)
    return [doc.image, ...(doc.gallery ?? [])]
  }

  it('tạo sản phẩm, tải nhiều ảnh, đổi ảnh đại diện', async () => {
    await admin.goto(`${BASE}/admin/san-pham/new`, { waitUntil: 'networkidle' })
    await admin.fill('#f-name', `Sản phẩm ${RUN}`)
    await admin.getByRole('button', { name: 'Thêm ảnh', exact: true }).click()
    const dialog = admin.getByRole('dialog', { name: 'Chọn ảnh' })
    await dialog
      .locator('input[type=file]')
      .setInputFiles([1, 2].map((n) => ({ name: `${RUN}-${n}.png`, mimeType: 'image/png', buffer: png })))
    await dialog.waitFor({ state: 'detached' })
    const [first, second] = await tiles()
    await admin.getByRole('button', { name: 'Tạo mới' }).click()
    await admin.waitForURL(/\/admin\/san-pham\/\d+/)
    productId = Number(admin.url().match(/san-pham\/(\d+)/)[1])
    assert.deepEqual(await photosOf(), [first, second])

    await admin.getByRole('button', { name: 'Ảnh 2: đặt làm ảnh đại diện' }).click()
    await admin.getByRole('button', { name: 'Lưu thay đổi' }).click()
    await admin.getByText('Đã lưu thay đổi').waitFor()
    assert.deepEqual(await photosOf(), [second, first])
  })

  it('không cho xóa ảnh đang được sản phẩm sử dụng', async () => {
    await admin.goto(`${BASE}/admin/thu-vien`, { waitUntil: 'networkidle' })
    await admin.locator('main input:not([type=file])').first().fill(`${RUN}-1`)
    await admin.locator(`main img[src*="${RUN}-1"]`).first().click()
    await admin.getByRole('button', { name: /Xóa/ }).first().click()
    await admin.getByText('đang được dùng').waitFor()
  })

  it('sửa menu và website cập nhật ngay', async () => {
    await api('/api/globals/menu', { method: 'POST', body: { items: null } })
    await admin.goto(`${BASE}/admin/menu`, { waitUntil: 'networkidle' })
    await admin.getByRole('button', { name: 'Thêm mục menu' }).click()
    const count = await admin.locator('[data-menu-item]').count()
    await admin.getByLabel(`Mục ${count}: tên`, { exact: true }).fill(RUN)
    await admin.getByLabel(`Mục ${count}: đường dẫn`, { exact: true }).fill('/lien-he')
    await admin.getByRole('button', { name: 'Lưu menu' }).click()
    await admin.getByText('Đã lưu menu').waitFor()
    assert.ok((await html('/')).includes(RUN))
  })

  it('khách và tài khoản biên tập không đọc được dữ liệu nhạy cảm', async () => {
    for (const path of ['/api/globals/calc', '/api/customer-leads', '/api/users']) {
      assert.ok([401, 403].includes((await fetch(BASE + path)).status), path)
    }
    const page = await browser.adminPage(undefined, editor.email, editor.password)
    assert.equal(await page.evaluate(async () => (await fetch('/api/globals/calc')).status), 403)
    await page.goto(`${BASE}/admin/bang-gia`, { waitUntil: 'networkidle' })
    assert.equal(page.url(), `${BASE}/admin`)
  })
})
