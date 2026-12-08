/** Trình sửa trang trực quan: gõ chữ, hoàn tác, thêm và di chuyển khối, nháp, xuất bản. */
import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'

import { BASE, RUN, api, html, openBrowser } from './helpers.mjs'

const BODY =
  '<main id="main"><section class="hb-section container"><h2 class="hb-heading">Tiêu đề gốc</h2><p>Hotline 0975 766 069</p></section></main>'

describe('trình sửa trang trực quan', () => {
  let browser, admin, page
  const path = `/${RUN}`

  before(async () => {
    browser = await openBrowser()
    page = (await api('/api/pages', { method: 'POST', body: { title: RUN, path, body: BODY } })).doc
    admin = await browser.adminPage({ width: 1366, height: 768 })
    await admin.goto(`${BASE}/admin/sua-trang/${page.id}`, { waitUntil: 'networkidle' })
    await admin.locator('[data-block-list] li').first().waitFor()
    await admin.waitForTimeout(500)
  })

  after(async () => {
    await api(`/api/pages/${page.id}`, { method: 'DELETE' })
    await browser.close()
  })

  const frame = () => admin.frameLocator('iframe[title="Bản xem trước"]')
  const button = (name) => admin.getByRole('button', { name, exact: true })
  const blocks = () => admin.locator('[data-block-list] li')
  const settle = () => admin.waitForTimeout(700)

  it('bản xem trước hiển thị đúng kích thước trên màn hình laptop', async () => {
    const box = await admin.locator('iframe[title="Bản xem trước"]').boundingBox()
    assert.ok(box.height > 300 && box.width > 600, JSON.stringify(box))
    assert.ok(await button('Xuất bản').isDisabled())
  })

  it('gõ chữ trực tiếp, hoàn tác và làm lại', async () => {
    const heading = frame().locator('h2').first()
    await heading.click()
    await admin.keyboard.press('Control+A')
    await admin.keyboard.type('Tiêu đề đã sửa')
    await settle()
    await button('↶ Hoàn tác').click()
    assert.equal(await heading.innerText(), 'Tiêu đề gốc')
    await button('↷ Làm lại').click()
    assert.equal(await heading.innerText(), 'Tiêu đề đã sửa')
  })

  it('thêm khối mẫu và đổi vị trí', async () => {
    await button('Thêm khối').click()
    await admin
      .getByRole('dialog')
      .getByRole('button', { name: /^Hỏi đáp/ })
      .click()
    await settle()
    assert.equal(await blocks().count(), 2)
    await button('Khối 2: đưa lên').click()
    await settle()
    assert.match(await blocks().first().innerText(), /Câu hỏi thường gặp/)
  })

  it('lưu nháp không đổi website, xuất bản thì đổi', async () => {
    await button('Lưu nháp').click()
    await admin.getByText('Đã lưu bản nháp').waitFor()
    assert.ok((await html(path)).includes('Tiêu đề gốc'))

    await button('Xuất bản').click()
    await admin.getByText('Đã xuất bản').waitFor()
    const live = await html(path)
    assert.ok(live.includes('Tiêu đề đã sửa') && live.indexOf('hb-faq') < live.indexOf('Tiêu đề đã sửa'))
    assert.doesNotMatch(live, /contenteditable|data-sdx|sx-token/)
  })

  it('số điện thoại được lưu ở dạng gốc để đổi theo Thông tin chung', async () => {
    assert.ok((await api(`/api/pages/${page.id}?depth=0`)).body.includes('0975 766 069'))
  })
})
