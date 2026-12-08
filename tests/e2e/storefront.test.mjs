/** Website công khai: trang chính, sản phẩm, công cụ ước tính, form liên hệ. */
import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'

import { BASE, RUN, api, html, openBrowser, uploadImage } from './helpers.mjs'

describe('website công khai', () => {
  let browser, product, category, images

  before(async () => {
    browser = await openBrowser()
    images = [await uploadImage('a'), await uploadImage('b')]
    category = (await api('/api/product-categories', { method: 'POST', body: { title: `Danh mục ${RUN}`, slug: RUN, visible: true } })).doc
    product = (
      await api('/api/products', {
        method: 'POST',
        body: {
          name: `Sản phẩm ${RUN}`,
          image: images[0].id,
          gallery: [images[1].id],
          categories: [category.id],
          price: '1.000.000₫',
          priceValue: 1000000,
          visible: true,
          order: 0,
        },
      })
    ).doc
  })

  after(async () => {
    await api(`/api/products/${product.id}`, { method: 'DELETE' })
    await api(`/api/product-categories/${category.id}`, { method: 'DELETE' })
    for (const image of images) await api(`/api/media/${image.id}`, { method: 'DELETE' })
    await api(`/api/customer-leads?where[name][like]=${RUN}`, { method: 'DELETE' })
    await browser.close()
  })

  it('các trang chính trả về 200, trang lạ trả 404', async () => {
    for (const path of ['/', '/san-pham', '/lien-he', '/cong-cu/tinh-tiet-kiem-dien', '/sitemap.xml', '/robots.txt', '/feed.xml']) {
      assert.equal((await fetch(BASE + path)).status, 200, path)
    }
    assert.equal((await fetch(`${BASE}/khong-ton-tai`)).status, 404)
  })

  it('trang danh mục và chi tiết sản phẩm hiện đúng dữ liệu, đủ ảnh', async () => {
    assert.ok((await html(`/danh-muc/${category.slug}`)).includes(`Sản phẩm ${RUN}`))
    const detail = await html(`/sp/${product.slug}`)
    assert.ok(detail.includes('1.000.000₫'))
    assert.equal((detail.match(/data-ct-thumb=/g) || []).length, 2)
  })

  it('công cụ ước tính trả kết quả khi chọn mức tiền điện', async () => {
    const page = await browser.newPage()
    await page.goto(`${BASE}/cong-cu/tinh-tiet-kiem-dien`, { waitUntil: 'networkidle' })
    await page.locator('[data-ev-bill="5000000"]').click()
    await page.waitForFunction(() => /triệu/.test(document.querySelector('[data-ev="price"]').textContent))
  })

  it('form yêu cầu báo giá tạo khách hàng mới trong quản trị', async () => {
    const page = await browser.newPage({ width: 390, height: 800 })
    await page.goto(`${BASE}/sp/${product.slug}`, { waitUntil: 'networkidle' })
    const form = page.locator('#yeu-cau-bao-gia form')
    await form.locator('[name=name]').fill(RUN)
    await form.locator('[name=phone]').fill('0900000000')
    await form.locator('[name=consent]').check()
    await form.locator('button[type=submit]').click()
    await page.waitForFunction(() => document.querySelector('#yeu-cau-bao-gia .form-status').textContent.includes('✓'))
    assert.equal((await api(`/api/customer-leads?where[name][equals]=${RUN}`)).totalDocs, 1)
  })
})
