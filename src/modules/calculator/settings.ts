// Cấu trúc, kiểm tra và đọc số liệu đầu vào của công cụ ước tính.
// File này KHÔNG được import config.json: nó chạy cả trên trình duyệt, còn giá nhập chỉ ở máy chủ.

export type Panel = { brand: string; model: string; wp: number; eff: number; tech: string; costWp: number }
export type Inverter = {
  brand: string
  model: string
  kw: number
  phase: string
  pvmax: number
  type: string
  warranty: number
  cost: number
}
export type Battery = { brand: string; model: string; kwh: number; usable: number; type: string; warranty: number; cost: number }
export type Roof = { label: string; detail: string; costPerKwp: number; m2PerKwp: number }
export type Tier = { label: string; detail: string; battery: string; inverters: Record<string, string[]> }

export type CalcSettings = {
  params: Record<string, number>
  tariff: [number, number, number][]
  panels: Panel[]
  inverters: Inverter[]
  batteries: Battery[]
  misc: Record<string, number>
  roofs: Record<string, Roof>
  equipment: Record<string, Tier>
  sizing: { panel: string; kwhPerKwp: number; minPanels: number; maxKwp1Phase: number; maxDcAc: number }
  bill: { min: number; max: number; step: number; default: number }
  priceBand: number
}

export const EDITABLE = [
  'params',
  'tariff',
  'panels',
  'inverters',
  'batteries',
  'misc',
  'roofs',
  'equipment',
  'sizing',
  'bill',
  'priceBand',
] as const
export const pickEditable = (config: any): CalcSettings =>
  structuredClone(Object.fromEntries(EDITABLE.map((key) => [key, config[key]])) as CalcSettings)

/** Có trong file số liệu gốc nhưng công thức không dùng (chi phí khung tính theo loại mái). */
export const UNUSED_MISC = ['Giàn khung thép (mái bê tông/ngói)']

export const PHASES = ['1 pha', '3 pha']
export const MAX_COMBO_ROWS = 40

export type ParamInfo = { key: string; label: string; percent?: boolean; min: number; max: number; help?: string }
export const PRICE_PARAMS: ParamInfo[] = [
  { key: 'markup', label: 'Hệ số lời (giá bán = giá nhập × hệ số)', min: 1, max: 3, help: 'Ví dụ 1,1 là lời 10% trên giá nhập.' },
  { key: 'vatQuote', label: 'VAT báo giá', percent: true, min: 0, max: 0.2 },
]
export const POWER_PARAMS: ParamInfo[] = [{ key: 'vatDien', label: 'VAT tiền điện', percent: true, min: 0, max: 0.2 }]
export const TECH_PARAMS: ParamInfo[] = [
  { key: 'dayShare', label: 'Tỷ lệ điện dùng ban ngày (mặc định)', percent: true, min: 0.2, max: 0.8 },
  { key: 'pr', label: 'Hệ số hiệu suất hệ thống', percent: true, min: 0.5, max: 1.2 },
  { key: 'eta', label: 'Hiệu suất sạc xả pin', percent: true, min: 0.5, max: 1 },
  { key: 'weather', label: 'Hệ số thời tiết', percent: true, min: 0.5, max: 1 },
  { key: 'priceGrowth', label: 'Giá điện tăng mỗi năm', percent: true, min: 0, max: 0.2 },
  { key: 'deg2', label: 'Suy giảm tấm pin năm thứ 2', percent: true, min: 0, max: 0.1 },
  { key: 'degN', label: 'Suy giảm mỗi năm sau đó', percent: true, min: 0, max: 0.05 },
  { key: 'disc', label: 'Lãi suất chiết khấu', percent: true, min: 0, max: 0.3 },
]

// ---------- Đọc số và công thức như ô Excel ----------
const readNumber = (text: string) => {
  const s = text.trim()
  // 1.250.000 hoặc 1.250,5 là kiểu viết Việt Nam; còn lại dấu phẩy hay chấm đều là dấu thập phân.
  const plain = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(',', '.')
  return /^\d+(\.\d+)?$/.test(plain) ? Number(plain) : NaN
}

/** Tính biểu thức gồm số, + - * / và ngoặc. Không dùng eval. */
function evaluate(expression: string): number {
  const tokens = expression.replace(/\s+/g, '').match(/\d[\d.,]*|[()+\-*/]|./g) || []
  let at = 0
  const sum = (): number => {
    let value = product()
    while (tokens[at] === '+' || tokens[at] === '-') value = tokens[at++] === '+' ? value + product() : value - product()
    return value
  }
  const product = (): number => {
    let value = atom()
    while (tokens[at] === '*' || tokens[at] === '/') value = tokens[at++] === '*' ? value * atom() : value / atom()
    return value
  }
  const atom = (): number => {
    const token = tokens[at++]
    if (token === '-') return -atom()
    if (token === '(') {
      const value = sum()
      return tokens[at++] === ')' ? value : NaN
    }
    return token ? readNumber(token) : NaN
  }
  const result = sum()
  return at === tokens.length ? result : NaN
}

/**
 * Giá trị người dùng gõ vào ô:
 * "1.250.000" là số; "=1200000*1,05" là công thức;
 * "*1,1", "+50000" tính trên số đang có; "+5%", "-10%" tăng giảm theo phần trăm.
 */
export function readCell(text: string, current: number): number {
  const s = text.trim().replace(/×/g, '*').replace(/đ|₫/gi, '')
  const percent = s.match(/^([+-])\s*([\d.,]+)\s*%$/)
  let value: number
  if (percent) value = current * (1 + (percent[1] === '+' ? 1 : -1) * (readNumber(percent[2]) / 100))
  else if (s.startsWith('=')) value = evaluate(s.slice(1))
  else if (/^[+\-*/]/.test(s)) value = evaluate(`${current}`.replace('.', ',') + s)
  else value = readNumber(s.replace(/%$/, ''))
  return Number.isFinite(value) ? Math.round(value * 1e6) / 1e6 : NaN
}

// ---------- Kiểm tra ----------
const fail = (message: string): never => {
  throw new Error(`Bảng giá: ${message}`)
}
const num = (value: unknown, name: string, min: number, max: number) => {
  const n = typeof value === 'number' ? value : NaN
  if (!Number.isFinite(n) || n < min || n > max)
    fail(`${name} phải là số từ ${min.toLocaleString('vi-VN')} đến ${max.toLocaleString('vi-VN')}.`)
  return n
}
const text = (value: unknown, name: string, max = 120, required = true) => {
  const s = String(value ?? '')
    .trim()
    .slice(0, max)
  if (required && !s) fail(`${name} đang để trống.`)
  return s
}
const rows = (value: unknown, name: string, max = 80): any[] => {
  if (!Array.isArray(value) || !value.length) fail(`${name}: cần ít nhất một dòng.`)
  const list = value as any[]
  return list.length > max ? fail(`${name}: tối đa ${max} dòng.`) : list
}
const unique = (list: { model: string }[], name: string) => {
  const seen = new Set<string>()
  for (const item of list) {
    if (seen.has(item.model)) fail(`${name}: model “${item.model}” bị trùng.`)
    seen.add(item.model)
  }
}

/** Kiểm tra số liệu mới. `base` là số liệu gốc, dùng để giữ đúng tên các mục mà công thức cần. */
export function normalizeCalc(input: any, base: CalcSettings): CalcSettings {
  if (!input || typeof input !== 'object') fail('dữ liệu không hợp lệ.')

  const params: Record<string, number> = {}
  for (const info of [...PRICE_PARAMS, ...POWER_PARAMS, ...TECH_PARAMS])
    params[info.key] = num(input.params?.[info.key], info.label, info.min, info.max)

  const tariff = rows(input.tariff, 'Giá điện', 10).map((row, i): [number, number, number] => [
    0,
    num(row?.[1], `Giá điện bậc ${i + 1}: mức kWh`, 1, 999999),
    num(row?.[2], `Giá điện bậc ${i + 1}: đơn giá`, 100, 100000),
  ])
  tariff.forEach((row, i) => {
    row[0] = i ? tariff[i - 1][1] : 0
    if (row[1] <= row[0]) fail(`Giá điện bậc ${i + 1}: mức kWh phải lớn hơn bậc trước.`)
  })
  // Bậc cuối không giới hạn số kWh.
  tariff[tariff.length - 1][1] = 999999

  const panels: Panel[] = rows(input.panels, 'Tấm pin').map((p, i) => ({
    brand: text(p?.brand, `Tấm pin dòng ${i + 1}: hãng`),
    model: text(p?.model, `Tấm pin dòng ${i + 1}: model`),
    wp: num(p?.wp, `Tấm pin “${p?.model}”: công suất Wp`, 100, 2000),
    eff: num(p?.eff, `Tấm pin “${p?.model}”: hiệu suất`, 0.05, 0.5),
    tech: text(p?.tech, 'Công nghệ tấm pin', 120, false),
    costWp: num(p?.costWp, `Tấm pin “${p?.model}”: giá nhập mỗi Wp`, 100, 100000),
  }))
  const inverters: Inverter[] = rows(input.inverters, 'Biến tần').map((v, i) => ({
    brand: text(v?.brand, `Biến tần dòng ${i + 1}: hãng`),
    model: text(v?.model, `Biến tần dòng ${i + 1}: model`),
    kw: num(v?.kw, `Biến tần “${v?.model}”: công suất kW`, 0.5, 500),
    phase: PHASES.includes(v?.phase) ? v.phase : fail(`Biến tần “${v?.model}”: chọn 1 pha hoặc 3 pha.`),
    pvmax: num(v?.pvmax, `Biến tần “${v?.model}”: PV tối đa`, 0.5, 1000),
    type: text(v?.type, 'Loại biến tần', 120, false),
    warranty: num(v?.warranty, `Biến tần “${v?.model}”: bảo hành (năm)`, 0, 50),
    cost: num(v?.cost, `Biến tần “${v?.model}”: giá nhập`, 100000, 2e9),
  }))
  const batteries: Battery[] = rows(input.batteries, 'Pin lưu trữ').map((b, i) => ({
    brand: text(b?.brand, `Pin dòng ${i + 1}: hãng`),
    model: text(b?.model, `Pin dòng ${i + 1}: model`),
    kwh: num(b?.kwh, `Pin “${b?.model}”: dung lượng`, 0.5, 1000),
    usable: num(b?.usable, `Pin “${b?.model}”: dung lượng dùng được`, 0.5, 1000),
    type: text(b?.type, 'Loại pin', 120, false),
    warranty: num(b?.warranty, `Pin “${b?.model}”: bảo hành (năm)`, 0, 50),
    cost: num(b?.cost, `Pin “${b?.model}”: giá nhập`, 100000, 2e9),
  }))
  unique(panels, 'Tấm pin')
  unique(inverters, 'Biến tần')
  unique(batteries, 'Pin lưu trữ')
  for (const b of batteries) if (b.usable > b.kwh) fail(`Pin “${b.model}”: dung lượng dùng được không thể lớn hơn dung lượng.`)

  const misc: Record<string, number> = {}
  for (const key of Object.keys(base.misc)) misc[key] = UNUSED_MISC.includes(key) ? base.misc[key] : num(input.misc?.[key], key, 0, 1e9)

  const roofs: Record<string, Roof> = {}
  for (const key of Object.keys(base.roofs)) {
    const r = input.roofs?.[key]
    const label = text(r?.label, 'Tên loại mái')
    roofs[key] = {
      label,
      detail: text(r?.detail, `${label}: mô tả`, 200, false),
      costPerKwp: num(r?.costPerKwp, `${label}: chi phí mỗi kWp`, 0, 1e9),
      m2PerKwp: num(r?.m2PerKwp, `${label}: m² mỗi kWp`, 1, 50),
    }
  }

  const equipment: Record<string, Tier> = {}
  for (const key of Object.keys(base.equipment)) {
    const t = input.equipment?.[key]
    const label = text(t?.label, 'Tên dòng thiết bị')
    const battery = text(t?.battery, `${label}: pin lưu trữ`)
    if (!batteries.some((b) => b.model === battery)) fail(`${label}: pin “${battery}” không còn trong danh sách pin.`)
    const lists: Record<string, string[]> = {}
    for (const phase of PHASES) {
      const chosen = (Array.isArray(t?.inverters?.[phase]) ? t.inverters[phase] : []).map(String)
      const found = chosen.map(
        (model: string) =>
          inverters.find((v) => v.model === model && v.phase === phase) ||
          fail(`${label}: biến tần “${model}” không còn trong danh sách ${phase}.`),
      )
      if (!found.length) fail(`${label}: cần chọn ít nhất một biến tần ${phase}.`)
      // Công thức chọn biến tần đầu tiên đủ tải nên phải xếp từ nhỏ đến lớn.
      lists[phase] = [...(found as Inverter[])].sort((a, b) => a.kw - b.kw).map((v) => v.model)
    }
    equipment[key] = { label, detail: text(t?.detail, `${label}: mô tả`, 200, false), battery, inverters: lists }
  }

  const s = input.sizing || {}
  const sizing = {
    panel: panels.some((p) => p.model === s.panel) ? String(s.panel) : fail('Chọn tấm pin dùng để tính cấu hình.'),
    kwhPerKwp: num(s.kwhPerKwp, 'Số kWh/tháng cho mỗi kWp', 30, 300),
    minPanels: Math.round(num(s.minPanels, 'Số tấm tối thiểu', 1, 100)),
    maxKwp1Phase: num(s.maxKwp1Phase, 'Công suất tối đa dùng điện 1 pha', 1, 100),
    maxDcAc: num(s.maxDcAc, 'Tỷ lệ DC/AC tối đa', 1, 3),
  }

  const bill = {
    min: Math.round(num(input.bill?.min, 'Mức tiền điện thấp nhất', 100000, 1e9)),
    max: Math.round(num(input.bill?.max, 'Mức tiền điện cao nhất', 100000, 1e9)),
    step: Math.round(num(input.bill?.step, 'Bước nhảy tiền điện', 50000, 1e9)),
    default: Math.round(num(input.bill?.default, 'Mức tiền điện mặc định', 100000, 1e9)),
  }
  if (bill.max <= bill.min) fail('Mức tiền điện cao nhất phải lớn hơn mức thấp nhất.')
  if ((bill.max - bill.min) % bill.step) fail('Khoảng từ mức thấp nhất đến cao nhất phải chia hết cho bước nhảy.')
  if ((bill.max - bill.min) / bill.step + 1 > MAX_COMBO_ROWS) fail(`Bảng combo tối đa ${MAX_COMBO_ROWS} dòng. Hãy tăng bước nhảy.`)
  if (bill.default < bill.min || bill.default > bill.max || (bill.default - bill.min) % bill.step)
    fail('Mức mặc định phải là một trong các mức của bảng.')

  return {
    params,
    tariff,
    panels,
    inverters,
    batteries,
    misc,
    roofs,
    equipment,
    sizing,
    bill,
    priceBand: num(input.priceBand, 'Biên độ khoảng giá', 0, 0.3),
  }
}
