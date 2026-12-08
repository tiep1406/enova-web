// CSS của website sau khi áp màu, phông và cỡ chữ trong "Giao diện".
import fs from 'node:fs'
import path from 'node:path'
import { cached } from '@/shared/cache'
import { getTheme } from '@/modules/appearance/appearance.repository'
import { themeCss } from '@/modules/appearance/theme'

const FILES = ['styles', 'premium-v2', 'mobile', 'enova']

export async function GET(_: Request, ctx: { params: Promise<{ name: string }> }) {
  const name = (await ctx.params).name.replace(/\.css$/, '')
  if (!FILES.includes(name)) return new Response('Not found', { status: 404 })
  const theme = await getTheme()
  const css = await cached(`theme-css:${name}:${JSON.stringify(theme)}`, async () =>
    themeCss(fs.readFileSync(path.join(process.cwd(), 'public/assets/css', `${name}.css`), 'utf8'), theme),
  )
  return new Response(css, {
    // Đường dẫn có mã phiên bản theo giao diện nên trình duyệt được phép lưu lâu.
    headers: {
      'content-type': 'text/css; charset=utf-8',
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  })
}
