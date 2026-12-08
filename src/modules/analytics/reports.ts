// Tổng hợp số liệu truy cập bằng SQL. Hàm này bỏ qua phân quyền của Payload,
// nên chỉ được gọi từ trang đã qua requireUser().
import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

export const RANGES = [
  { key: 'today', label: 'Hôm nay', days: 1 },
  { key: '7', label: '7 ngày', days: 7 },
  { key: '30', label: '30 ngày', days: 30 },
  { key: '90', label: '90 ngày', days: 90 },
] as const

const DAY = 86_400_000
const HOUR = 3_600_000
const TZ = 7 * HOUR
const startOfDay = (t: number) => Math.floor((t + TZ) / DAY) * DAY - TZ
const iso = (t: number) => new Date(t).toISOString()

export type Row = { label: string; value: number; extra?: number }
export type Bucket = { key: string; label: string; full: string; views: number; visitors: number }
export type Totals = { views: number; visitors: number; sessions: number; bounce: number; perSession: number }

export async function getTraffic(payload: Payload, days: number, includeInternal: boolean) {
  const db = (payload.db as any).drizzle
  const run = async (query: ReturnType<typeof sql>) => (await db.execute(query)).rows as any[]

  const now = Date.now()
  const from = startOfDay(now) - (days - 1) * DAY
  const staff = includeInternal ? sql`TRUE` : sql`internal IS NOT TRUE`
  const within = (a: number, b: number) => sql`created_at >= ${iso(a)} AND created_at < ${iso(b)} AND ${staff}`
  const range = within(from, now + 1000)
  const person = sql`COALESCE(visitor, sid)`

  const totals = async (a: number, b: number): Promise<Totals> => {
    const [r] = await run(sql`
      WITH s AS (SELECT sid, COUNT(*) AS n FROM page_views WHERE ${within(a, b)} GROUP BY sid)
      SELECT
        (SELECT COUNT(*) FROM page_views WHERE ${within(a, b)}) AS views,
        (SELECT COUNT(DISTINCT ${person}) FROM page_views WHERE ${within(a, b)}) AS visitors,
        COUNT(*) AS sessions,
        COUNT(*) FILTER (WHERE n = 1) AS single
      FROM s`)
    const views = Number(r.views),
      sessions = Number(r.sessions)
    return {
      views,
      sessions,
      visitors: Number(r.visitors),
      bounce: sessions ? (Number(r.single) / sessions) * 100 : 0,
      perSession: sessions ? views / sessions : 0,
    }
  }

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> =>
    (await run(query)).map((r) => ({
      label: String(r.label),
      value: Number(r.value),
      extra: r.extra === undefined ? undefined : Number(r.extra),
    }))

  const byPerson = (column: 'device' | 'browser' | 'os') =>
    rows(sql`SELECT COALESCE(NULLIF(${sql.raw(column)}, ''), 'Không rõ') AS label, COUNT(DISTINCT ${person}) AS value
             FROM page_views WHERE ${range} GROUP BY 1 ORDER BY 2 DESC LIMIT 8`)

  // Lượt đầu tiên của mỗi phiên quyết định nguồn và trang vào.
  const firstHit = sql`SELECT DISTINCT ON (sid) sid, path, source, campaign FROM page_views WHERE ${range} ORDER BY sid, created_at, id`
  const unit = days === 1 ? 'hour' : 'day'

  const [current, previous, series, pages, entries, sources, campaigns, devices, browsers, systems, live, livePages] = await Promise.all([
    totals(from, now + 1000),
    // So với kỳ liền trước, tính đến cùng thời điểm trong ngày.
    totals(from - days * DAY, now - days * DAY),
    run(sql`SELECT to_char(date_trunc(${sql.raw(`'${unit}'`)}, created_at AT TIME ZONE 'Asia/Ho_Chi_Minh'), 'YYYY-MM-DD HH24') AS key,
              COUNT(*) AS views, COUNT(DISTINCT ${person}) AS visitors
            FROM page_views WHERE ${range} GROUP BY 1`),
    rows(
      sql`SELECT path AS label, COUNT(*) AS value, COUNT(DISTINCT ${person}) AS extra FROM page_views WHERE ${range} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 15`,
    ),
    rows(sql`SELECT path AS label, COUNT(*) AS value FROM (${firstHit}) f GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 8`),
    rows(
      sql`SELECT COALESCE(NULLIF(source, ''), 'Trực tiếp') AS label, COUNT(*) AS value FROM (${firstHit}) f GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 10`,
    ),
    rows(
      sql`SELECT campaign AS label, COUNT(*) AS value FROM (${firstHit}) f WHERE COALESCE(campaign, '') <> '' GROUP BY 1 ORDER BY 2 DESC LIMIT 8`,
    ),
    byPerson('device'),
    byPerson('browser'),
    byPerson('os'),
    run(sql`SELECT COUNT(DISTINCT ${person}) AS n FROM page_views WHERE ${within(now - 5 * 60_000, now + 1000)}`),
    rows(
      sql`SELECT path AS label, COUNT(DISTINCT ${person}) AS value FROM page_views WHERE ${within(now - 5 * 60_000, now + 1000)} GROUP BY 1 ORDER BY 2 DESC LIMIT 5`,
    ),
  ])

  const found = new Map(series.map((r) => [String(r.key), r]))
  const count = days === 1 ? Math.floor((now - from) / HOUR) + 1 : days
  const buckets: Bucket[] = Array.from({ length: count }, (_, i) => {
    const local = iso(from + i * (days === 1 ? HOUR : DAY) + TZ)
    const key = days === 1 ? `${local.slice(0, 10)} ${local.slice(11, 13)}` : `${local.slice(0, 10)} 00`
    const date = `${local.slice(8, 10)}/${local.slice(5, 7)}`
    const hit = found.get(key)
    return {
      key,
      label: days === 1 ? `${local.slice(11, 13)}h` : date,
      full: days === 1 ? `${local.slice(11, 13)}:00 – ${local.slice(11, 13)}:59, ${date}` : `${date}/${local.slice(0, 4)}`,
      views: Number(hit?.views || 0),
      visitors: Number(hit?.visitors || 0),
    }
  })

  return {
    from,
    current,
    previous,
    buckets,
    pages,
    entries,
    sources,
    campaigns,
    devices,
    browsers,
    systems,
    live: Number(live[0].n),
    livePages,
  }
}
