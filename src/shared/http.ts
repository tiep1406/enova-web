// Tiện ích cho các API công khai.
const hits: Map<string, number[]> = ((globalThis as any).__sdxRate ??= new Map())

export const clientIp = (req: Request) =>
  // Chỉ đáng tin khi chạy sau reverse proxy có ghi đè các header này.
  req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local'

export function rateLimited(key: string, max: number, windowMs: number) {
  const now = Date.now()
  if (hits.size > 10_000) hits.clear()
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs)
  list.push(now)
  hits.set(key, list)
  return list.length > max
}

export async function readJson(req: Request, maxBytes = 8_000): Promise<Record<string, unknown> | null> {
  const raw = await req.text()
  if (raw.length > maxBytes) return null
  try {
    const data = JSON.parse(raw)
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null
  } catch {
    return null
  }
}

export const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
