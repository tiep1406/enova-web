// Áp giao diện đã chọn lên HTML của một trang.
import crypto from 'node:crypto'

import { DEFAULT_LOGO, headingCss, needsCss, recolorText, themeCss, type Theme } from './theme'

export function applyTheme(html: string, theme: Theme) {
  if (theme.logo) html = html.replace(new RegExp(`(<img\\b[^>]*?src=")${DEFAULT_LOGO}(")`, 'g'), (_, a, b) => a + theme.logo + b)
  if (!needsCss(theme)) return html

  const version = crypto
    .createHash('sha1')
    .update(JSON.stringify([theme.primary, theme.accent, theme.bodyFont, theme.textScale]))
    .digest('hex')
    .slice(0, 8)
  html = html.replace(
    /href="\/assets\/css\/(styles|premium-v2|mobile|enova)\.css(?:\?v=([\w.-]*))?"/g,
    (_, name, v = '') => `href="/theme-css/${name}.css?v=${v}-${version}"`,
  )
  // Màu và cỡ chữ viết thẳng trong trang: khối <style> và hình vẽ SVG (lớp phủ xanh của banner).
  html = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/g, (_, open, css, close) => open + themeCss(css, theme) + close)
  html = html.replace(
    /\b(stop-color|flood-color|fill|stroke)="(#[0-9a-fA-F]{3,8})"/g,
    (_, attr, color) => `${attr}="${recolorText(color, theme)}"`,
  )
  const heading = headingCss(theme)
  return heading ? html.replace('</head>', () => `${heading}</head>`) : html
}
