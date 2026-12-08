import { getPayload } from 'payload'
import config from '@payload-config'
import { clientIp, rateLimited, readJson, str } from '@/shared/http'

export const dynamic = 'force-dynamic'

const fail = (error: string, status = 400) => Response.json({ error }, { status })

export async function POST(req: Request) {
  if (!req.headers.get('content-type')?.includes('application/json')) return fail('Dữ liệu không hợp lệ.', 415)
  if (rateLimited('lead:' + clientIp(req), 5, 10 * 60_000)) return fail('Bạn gửi quá nhiều lần, vui lòng thử lại sau.', 429)

  const data = await readJson(req)
  if (!data) return fail('Dữ liệu không hợp lệ.')
  // Bot điền vào ô ẩn: trả về thành công giả, không lưu.
  if (str(data.website, 200)) return Response.json({ ok: true })

  const name = str(data.name, 90)
  const phone = str(data.phone, 20)
  const digits = phone.replace(/\D/g, '')
  if (name.length < 2) return fail('Vui lòng nhập họ tên.')
  if (!/^[0-9+(). -]{9,20}$/.test(phone) || digits.length < 9 || digits.length > 12) return fail('Số điện thoại không hợp lệ.')
  if (!data.consent) return fail('Vui lòng đồng ý với chính sách bảo mật.')

  const payload = await getPayload({ config })
  const lead = {
    name,
    phone,
    location: str(data.location, 140),
    type: str(data.type, 90),
    message: str(data.message, 1500),
    source: str(data.source, 40) || 'website',
  }

  await payload.create({ collection: 'customer-leads', data: { ...lead, status: 'new' } })

  const webhook = process.env.LEAD_WEBHOOK_URL
  if (webhook) {
    // Không để lỗi thông báo làm hỏng việc tiếp nhận khách.
    void fetch(webhook, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(lead),
      signal: AbortSignal.timeout(5000),
    }).catch((err) => payload.logger.error({ err }, 'Gửi webhook khách mới thất bại'))
  }

  return Response.json({ ok: true }, { status: 201 })
}
