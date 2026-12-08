// Phân loại một lượt xem: nguồn truy cập, thiết bị, trình duyệt và mã khách ẩn danh.
import { createHash } from 'node:crypto'

const SOURCES: [RegExp, string][] = [
  [/(^|\.)google\./, 'Google'],
  [/(^|\.)bing\.com$/, 'Bing'],
  [/(^|\.)coccoc\.com$/, 'Cốc Cốc'],
  [/(^|\.)(facebook|fb|messenger)\.(com|me)$/, 'Facebook'],
  [/(^|\.)zalo\.(me|vn)$|(^|\.)zaloapp\.com$|^zalo$/, 'Zalo'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'],
  [/(^|\.)tiktok\.com$/, 'TikTok'],
  [/(^|\.)(chatgpt\.com|openai\.com)$/, 'ChatGPT'],
  [/(^|\.)perplexity\.ai$/, 'Perplexity'],
]
const NAMED: Record<string, string> = {
  google: 'Google',
  facebook: 'Facebook',
  fb: 'Facebook',
  zalo: 'Zalo',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  bing: 'Bing',
  'chatgpt.com': 'ChatGPT',
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return ''
  }
}

/** Trả về '' khi lượt xem đến từ chính website (chuyển trang nội bộ). */
export function classifySource(referrer: string, query: string, ownHosts: string[]) {
  const params = new URLSearchParams(query)
  const campaign = (params.get('utm_campaign') || '').slice(0, 80)
  const utm = (params.get('utm_source') || '').trim().toLowerCase().slice(0, 40)
  const host = hostOf(referrer)
  const own = ownHosts.map((h) =>
    h
      .split(':')[0]
      .toLowerCase()
      .replace(/^www\./, ''),
  )

  if (utm) return { source: NAMED[utm] || utm, campaign }
  if (params.has('gclid')) return { source: 'Google Ads', campaign }
  if (host && own.includes(host)) return { source: '', campaign }
  if (params.has('fbclid')) return { source: 'Facebook', campaign }
  if (!host) return { source: 'Trực tiếp', campaign }
  return { source: SOURCES.find(([re]) => re.test(host))?.[1] || host.slice(0, 80), campaign }
}

export function parseAgent(ua: string) {
  // Android không có chữ "Mobi" là máy tính bảng. Xét cả chuỗi vì app như Zalo chèn thêm chữ "android" ở cuối.
  const tablet = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobi/i.test(ua))
  const device = tablet ? 'Máy tính bảng' : /Mobi|iPhone|Android/i.test(ua) ? 'Điện thoại' : 'Máy tính'
  // Thứ tự quan trọng: nhiều trình duyệt cũng tự xưng là Chrome/Safari.
  const browser = /Zalo/i.test(ua)
    ? 'Trong app Zalo'
    : /FBAN|FBAV|FB_IAB|Instagram/i.test(ua)
      ? 'Trong app Facebook'
      : /coc_coc/i.test(ua)
        ? 'Cốc Cốc'
        : /Edg(e|A|iOS)?\//.test(ua)
          ? 'Edge'
          : /OPR\/|Opera/.test(ua)
            ? 'Opera'
            : /SamsungBrowser/.test(ua)
              ? 'Samsung Internet'
              : /Firefox|FxiOS/.test(ua)
                ? 'Firefox'
                : /Chrome|CriOS/.test(ua)
                  ? 'Chrome'
                  : /Safari/.test(ua)
                    ? 'Safari'
                    : 'Khác'
  const os = /iPhone|iPad|iPod/.test(ua)
    ? 'iOS'
    : /Android/.test(ua)
      ? 'Android'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Mac OS X/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'Khác'
  return { device, browser, os }
}

// Mã khách đổi mỗi ngày và không đảo ngược được: đếm được khách mà không lưu IP hay cookie.
export function visitorId(ip: string, ua: string) {
  const day = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10)
  return createHash('sha256').update(`${process.env.PAYLOAD_SECRET}|${day}|${ip}|${ua}`).digest('hex').slice(0, 24)
}

export const isBot = (ua: string) =>
  !ua || /bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|facebookexternalhit|curl|wget|python|node|monitor/i.test(ua)
