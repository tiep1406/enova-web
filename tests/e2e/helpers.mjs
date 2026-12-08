/**
 * Tiện ích cho test đầu cuối. Test tạo và xóa dữ liệu nên mặc định chỉ chạy với máy cục bộ.
 *
 * Biến môi trường: E2E_BASE_URL, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD, E2E_BROWSER_CHANNEL,
 * E2E_ALLOW_REMOTE=1 (chỉ khi chủ động chạy trên máy chủ thử nghiệm).
 */
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

export const BASE = (process.env.E2E_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const EMAIL = process.env.E2E_ADMIN_EMAIL || process.env.ADMIN_EMAIL
const PASSWORD = process.env.E2E_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD

if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE) && process.env.E2E_ALLOW_REMOTE !== '1') {
  throw new Error(`Từ chối chạy test ghi dữ liệu vào ${BASE}. Đặt E2E_ALLOW_REMOTE=1 nếu đây là máy chủ thử nghiệm.`)
}
assert.ok(EMAIL && PASSWORD, 'Cần E2E_ADMIN_EMAIL và E2E_ADMIN_PASSWORD (hoặc ADMIN_EMAIL, ADMIN_PASSWORD).')

export const RUN = `e2e-${Date.now().toString(36)}`

async function login(email, password) {
  const response = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const body = await response.json()
  assert.ok(body.token, `Đăng nhập thất bại: ${response.status}`)
  return body.token
}

let token
/** REST API của Payload với quyền quản trị: dùng để chuẩn bị và dọn dữ liệu. */
export async function api(path, { method = 'GET', body, form } = {}) {
  token ??= await login(EMAIL, PASSWORD)
  const response = await fetch(BASE + path, {
    method,
    headers: { authorization: `JWT ${token}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: form ?? (body ? JSON.stringify(body) : undefined),
  })
  const data = await response.json().catch(() => null)
  assert.ok(response.ok, `${method} ${path} -> ${response.status} ${JSON.stringify(data).slice(0, 300)}`)
  return data
}

export const html = async (path) => (await fetch(BASE + path)).text()

/** Ảnh PNG một màu để thử tải lên. */
export const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')

export async function uploadImage(name) {
  const form = new FormData()
  form.append('file', new Blob([png], { type: 'image/png' }), `${RUN}-${name}.png`)
  form.append('_payload', JSON.stringify({ alt: name }))
  return (await api('/api/media', { method: 'POST', form })).doc
}

/** Mở trình duyệt; mọi lỗi JavaScript trên trang làm test thất bại. */
export async function openBrowser() {
  const browser = await chromium.launch({ channel: process.env.E2E_BROWSER_CHANNEL || 'chrome' })
  const errors = []
  const newPage = async (viewport = { width: 1440, height: 900 }) => {
    const context = await browser.newContext({ viewport })
    await context.addInitScript(() => localStorage.setItem('sdx_cookie_choice', 'reject'))
    const page = await context.newPage()
    page.on('pageerror', (error) => errors.push(`${page.url()}: ${error.message}`))
    page.on('dialog', (dialog) => dialog.accept())
    return page
  }
  const adminPage = async (viewport, email = EMAIL, password = PASSWORD) => {
    const page = await newPage(viewport)
    await page.goto(`${BASE}/admin/login`, { waitUntil: 'networkidle' })
    await page.fill('#email', email)
    await page.fill('#password', password)
    await page.click('button[type=submit]')
    await page.waitForURL(`${BASE}/admin`)
    return page
  }
  return {
    newPage,
    adminPage,
    close: async () => {
      await browser.close()
      assert.deepEqual(errors, [], 'Có lỗi JavaScript trên trang')
    },
  }
}
