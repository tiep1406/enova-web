import { getSettings } from '@/modules/appearance/appearance.repository'
import { clientIp, rateLimited, readJson, str } from '@/shared/http'

export const dynamic = 'force-dynamic'

// Trợ lý trả lời theo từ khóa (không dùng dịch vụ AI bên ngoài).
const RULES: { keys: string[]; answer: string; url?: string }[] = [
  {
    keys: ['gia', 'bao gia', 'chi phi', 'bao nhieu tien'],
    answer:
      'Chi phí phụ thuộc công suất, loại mái và hệ hòa lưới hay có lưu trữ. Bạn gửi giúp **tiền điện hàng tháng** và **diện tích mái**, hoặc để lại số điện thoại để kỹ sư báo giá.',
    url: '/dat-lich-khao-sat',
  },
  {
    keys: ['tiet kiem', 'tien dien', 'cong suat', 'kwp', 'dien tich', 'hoan von'],
    answer:
      'Bạn có thể ước tính công suất, mức tiết kiệm và thời gian hoàn vốn bằng công cụ tính. Kết quả chỉ là ước tính, cần khảo sát thực tế để chốt phương án.',
    url: '/cong-cu/tinh-tiet-kiem-dien',
  },
  {
    keys: ['hybrid', 'luu tru', 'pin lithium', 'mat dien'],
    answer: 'Hệ **Hybrid** có pin lưu trữ giúp dùng điện mặt trời vào buổi tối và dự phòng khi mất điện.',
    url: '/danh-muc/pin-luu-tru-lithium',
  },
  {
    keys: ['bao hanh', 'bao tri', 'bao duong'],
    answer: 'Mỗi thiết bị và hạng mục thi công có thời hạn bảo hành riêng. Kỹ sư sẽ ghi rõ trong báo giá và hợp đồng.',
    url: '/dich-vu/bao-tri-nang-cap',
  },
  { keys: ['du an', 'cong trinh'], answer: 'Mời bạn xem các dự án ENOVA đã thực hiện.', url: '/du-an' },
  { keys: ['san pham', 'tam pin', 'inverter', 'bien tan'], answer: 'Mời bạn xem danh mục thiết bị.', url: '/san-pham' },
]

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')

export async function POST(req: Request) {
  if (rateLimited('chat:' + clientIp(req), 30, 60_000))
    return Response.json({ error: 'Bạn gửi quá nhanh, vui lòng thử lại.' }, { status: 429 })
  const data = await readJson(req)
  const message = str(data?.message, 800)
  if (!message) return Response.json({ error: 'Tin nhắn trống.' }, { status: 400 })

  const settings = await getSettings()
  const q = ` ${normalize(message).replace(/[^a-z0-9]+/g, ' ')} `
  const has = (k: string) => q.includes(` ${k} `)
  if (has('dia chi') || has('o dau'))
    return Response.json({
      answer: settings.addressLong
        ? `Trụ sở: ${settings.addressLong}.${settings.hours ? ` Giờ làm việc: ${settings.hours}.` : ''}`
        : `Bạn liên hệ hotline ${settings.phoneDisplay} hoặc email ${settings.email}.`,
      url: '/lien-he',
    })

  // Chọn nhóm khớp nhiều từ khóa nhất.
  const best = RULES.map((r) => ({ r, n: r.keys.filter(has).length })).sort((a, b) => b.n - a.n)[0]
  if (best.n > 0) return Response.json({ answer: best.r.answer, url: best.r.url })

  return Response.json({
    answer: `Cảm ơn bạn! Để được tư vấn chính xác, hãy để lại số điện thoại hoặc gọi **${settings.phoneDisplay}** để kỹ sư hỗ trợ.`,
    url: '/lien-he',
  })
}
