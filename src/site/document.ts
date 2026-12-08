/** Ghép tài liệu HTML hoàn chỉnh và chạy qua chuỗi hậu xử lý (pipeline). */
import { getMenu, getSettings, getTheme } from '@/modules/appearance/appearance.repository'
import { applyTheme } from '@/modules/appearance/theme-apply'
import { hideAiAssistant } from '@/shared/features'
import { jsonLdScript } from '@/shared/html/escape'
import { BASE_PLACEHOLDER, OVERRIDE_STYLESHEETS, SITE_URL, SMOOTH_NAVIGATION } from './config'
import { optimizeImages } from './images'
import { FOOTER, renderHeader } from './layout/chrome'
import { applyContact } from './layout/contact'

type Transform = (html: string) => string

const pipe = (html: string, transforms: Transform[]) => transforms.reduce((result, transform) => transform(result), html)

export const resolveBaseUrl = (head: string) => head.split(BASE_PLACEHOLDER).join(SITE_URL)

/** Khung trang (head, đầu trang, nội dung, chân trang) đã áp thông tin liên hệ và giao diện. */
export async function renderShell(pagePath: string, head: string, body: string, extraTransforms: Transform[] = []) {
  const [settings, theme, menu] = [await getSettings(), await getTheme(), await getMenu()]
  const html = `<!doctype html><html lang="vi"><head>${head}</head>${renderHeader(pagePath, menu, theme)}${body}${FOOTER}`
  return pipe(html, [hideAiAssistant, (h) => applyContact(h, settings), (h) => applyTheme(h, theme), ...extraTransforms])
}

export async function renderDocument(pagePath: string, head: string, body: string) {
  const settings = await getSettings()
  const organization = jsonLdScript({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'ENOVA',
    legalName: 'Công ty Cổ phần Dịch vụ Kỹ thuật và Năng lượng Enova',
    url: SITE_URL,
    logo: `${SITE_URL}/assets/enova-logo.png`,
    telephone: settings.phoneIntl,
    email: settings.email,
    address: settings.addressLong || undefined,
  })
  return renderShell(pagePath, `${resolveBaseUrl(head)}${organization}${OVERRIDE_STYLESHEETS}${SMOOTH_NAVIGATION}`, body, [optimizeImages])
}
