import { estimate, parseInput } from '@/modules/calculator/view'
import { getCalcConfig } from '@/modules/calculator/repository'
import { clientIp, rateLimited, readJson } from '@/shared/http'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  // Kéo thanh trượt gửi nhiều yêu cầu liên tiếp nên giới hạn rộng.
  if (rateLimited('calc:' + clientIp(req), 240, 60_000))
    return Response.json({ error: 'Bạn thao tác quá nhanh, vui lòng đợi một chút.' }, { status: 429 })
  const data = await readJson(req, 2_000)
  if (!data) return Response.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 })
  const config = await getCalcConfig()
  return Response.json(estimate(parseInput(data, config), config))
}
