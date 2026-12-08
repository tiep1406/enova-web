'use server'
// Thao tác của màn "Bảng giá công cụ tính". Chỉ quản trị viên.
import crypto from 'node:crypto'
import { revalidatePath } from 'next/cache'

import { comboRows, estimate, comboCells, type ComboCells } from './view'
import { Engine } from './engine'
import { normalizeCalc, type CalcSettings } from './settings'
import { defaultSettings, savedSettings, withSettings } from './repository'
import { requireAdmin } from '@/modules/auth/session'
import { attempt, type Result } from '@/shared/actions'

export type ComboKey = 'hybrid' | 'premium' | 'nobat'
export type PreviewRow = { bill: number; cells: Record<ComboKey, ComboCells>; old: Record<ComboKey, ComboCells> | null }
export type Breakdown = {
  lines: { name: string; qty: number; unit: number; amount: number }[]
  pre: number
  vat: number
  total: number
  low: number
  high: number
}

const hashOf = (value: unknown) => crypto.createHash('sha1').update(JSON.stringify(value)).digest('hex')

const admin = () => requireAdmin('Chỉ quản trị viên được xem và sửa bảng giá.')
/** Lỗi kiểm tra số liệu bắt đầu bằng "Bảng giá:" và được hiển thị cho người dùng. */
const guard = <T>(work: () => Promise<Result<T>>) => attempt<T>(work, (message) => message.startsWith('Bảng giá:'))

const current = async () => (await savedSettings()) || defaultSettings()

export async function loadCalcAction(): Promise<Result<{ settings: CalcSettings; hash: string; custom: boolean }>> {
  return guard<{ settings: CalcSettings; hash: string; custom: boolean }>(async () => {
    await admin()
    const saved = await savedSettings()
    const settings = saved || defaultSettings()
    return { ok: true, settings, hash: hashOf(settings), custom: Boolean(saved) }
  })
}

const cellsByBill = (config: any) =>
  new Map(
    comboRows(config).map((r) => [r.bill, { hybrid: comboCells(r.hybrid), premium: comboCells(r.premium), nobat: comboCells(r.nobat) }]),
  )

/** Tính thử bảng combo bằng số liệu đang sửa, kèm số đang áp dụng để so sánh. Chi tiết báo giá cho một ô. */
export async function previewCalcAction(
  draft: CalcSettings,
  focus: { bill: number; key: ComboKey },
): Promise<Result<{ rows: PreviewRow[]; detail: Breakdown | null }>> {
  return guard<{ rows: PreviewRow[]; detail: Breakdown | null }>(async () => {
    await admin()
    const next = withSettings(normalizeCalc(draft, defaultSettings()))
    const now = cellsByBill(withSettings(await current()))
    const rows = [...cellsByBill(next)].map(([bill, cells]) => ({ bill, cells, old: now.get(bill) || null }))

    let detail: Breakdown | null = null
    const bill = rows.some((r) => r.bill === focus.bill) ? focus.bill : rows[0]?.bill
    if (bill) {
      const input = {
        province: 'Hà Nội',
        bill,
        roof: 'ton',
        roofArea: null,
        dayShare: next.params.dayShare,
        tier: focus.key === 'premium' ? 'premium' : 'standard',
        solution: focus.key === 'nobat' ? 'nobat' : 'hybrid',
      }
      const quote = Engine.quote(next, Engine.size(next, input))
      const price = estimate(input, next).price
      detail = {
        lines: quote.lines
          .filter((l: any) => l.qty && l.unit)
          .map((l: any) => ({ name: l.name, qty: l.qty, unit: l.unit, amount: l.qty * l.unit })),
        pre: quote.pre,
        vat: quote.vat,
        total: quote.total,
        low: price.low,
        high: price.high,
      }
    }
    return { ok: true, rows, detail }
  })
}

/** settings = null: quay về số liệu gốc theo file Excel. */
export async function saveCalcAction(
  settings: CalcSettings | null,
  baseHash: string,
  force = false,
): Promise<Result<{ settings: CalcSettings; hash: string }>> {
  return guard<{ settings: CalcSettings; hash: string }>(async () => {
    const { payload, user } = await admin()
    if (!force && hashOf(await current()) !== baseHash)
      return { ok: false, conflict: true, error: 'Bảng giá đã được cập nhật ở nơi khác sau khi bạn mở màn này.' }
    const data = settings === null ? null : normalizeCalc(settings, defaultSettings())
    await payload.updateGlobal({ slug: 'calc', data: { data } as any, user, overrideAccess: false })
    revalidatePath('/admin/bang-gia')
    const saved = data || defaultSettings()
    return { ok: true, settings: saved, hash: hashOf(saved) }
  })
}

export async function calcVersionsAction(): Promise<Result<{ versions: { id: string; at: string; settings: CalcSettings }[] }>> {
  return guard<{ versions: { id: string; at: string; settings: CalcSettings }[] }>(async () => {
    const { payload, user } = await admin()
    const res = await payload.findGlobalVersions({ slug: 'calc', sort: '-createdAt', limit: 50, depth: 0, user, overrideAccess: false })
    const seen = new Set([hashOf(await current())])
    const versions: { id: string; at: string; settings: CalcSettings }[] = []
    for (const v of res.docs as any[]) {
      const settings = (v.version?.data || defaultSettings()) as CalcSettings
      const hash = hashOf(settings)
      if (seen.has(hash)) continue
      seen.add(hash)
      versions.push({ id: String(v.id), at: v.createdAt, settings })
    }
    return { ok: true, versions }
  })
}
