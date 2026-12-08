import { getPayload } from 'payload'
import config from '@payload-config'
import { clientIp, rateLimited, readJson, str } from '@/shared/http'
import { classifySource, isBot, parseAgent, visitorId } from '@/modules/analytics/traffic'
import { SITE_URL } from '@/site/config'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const done = new Response(null, { status: 204 })
  const ip = clientIp(req)
  if (rateLimited('hit:' + ip, 60, 60_000)) return done
  const ua = req.headers.get('user-agent') || ''
  if (isBot(ua)) return done
  const data = await readJson(req, 4000)
  const path = str(data?.path, 200).split(/[?#]/)[0].replace(/\/+$/, '') || '/'
  if (!str(data?.path, 200).startsWith('/') || /^\/(admin|cms|api)(\/|$)/.test(path)) return done

  const payload = await getPayload({ config })
  // Người đang đăng nhập quản trị được đánh dấu là nội bộ để không làm sai số liệu.
  const internal = req.headers.get('cookie')?.includes('payload-token=')
    ? Boolean((await payload.auth({ headers: req.headers })).user)
    : false
  const referrer = str(data?.referrer, 300)
  const { source, campaign } = classifySource(referrer, str(data?.query, 500), [req.headers.get('host') || '', new URL(SITE_URL).host])

  await payload.create({
    collection: 'page-views',
    data: {
      path,
      sid: str(data?.sid, 60),
      referrer: referrer.split(/[?#]/)[0], // bỏ tham số để không lưu thông tin riêng trong URL
      source,
      campaign,
      visitor: visitorId(ip, ua),
      ...parseAgent(ua),
      internal,
    },
  })
  return done
}
