// Công cụ ước tính ENOVA phía máy chủ.
// Số liệu đầu vào (có GIÁ NHẬP và hệ số lời) do store.ts cung cấp; ở đây chỉ trả ra số liệu bán cho khách.
import { esc } from '@/shared/html/escape'
import { Engine } from './engine'

const fmt = (n: number) => Math.round(n).toLocaleString('vi-VN')
const dec = (n: number, d = 1) => n.toLocaleString('vi-VN', { maximumFractionDigits: d })
// Mã pin trong file cấu hình còn dòng nhắc "(nhập đúng model)": không đưa dòng nhắc ra web.
const cleanModel = (m: string) => m.replace(/\s*\(nhập đúng model\)\s*/i, '').trim()

export const SOLUTIONS = [
  ['hybrid', 'Hybrid có pin lưu trữ', 'Dùng điện mặt trời cả buổi tối, có điện khi mất lưới'],
  ['nobat', 'Hybrid, lắp pin sau', 'Chỉ dùng ban ngày; biến tần sẵn sàng gắn thêm pin'],
] as const

export type CalcInput = {
  province: string
  bill: number
  roof: string
  roofArea: number | null
  solution: string
  tier: string
  dayShare: number
}

const has = (o: object, k: unknown) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k)

/** Đưa dữ liệu khách gửi lên về khoảng hợp lệ. */
export function parseInput(q: Record<string, unknown>, C: any): CalcInput {
  const num = (v: unknown, min: number, max: number, fallback: number) => {
    const n = Number(v)
    return Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, n)) : fallback
  }
  const step = C.bill.step as number
  const area = Number(q.roofArea)
  return {
    province: C.provinces.some((p: any) => p.name === q.province) ? String(q.province) : C.provinces[0].name,
    bill: C.bill.min + Math.round((num(q.bill, C.bill.min, C.bill.max, C.bill.default) - C.bill.min) / step) * step,
    roof: has(C.roofs, q.roof) ? String(q.roof) : 'ton',
    roofArea: Number.isFinite(area) && area > 0 ? Math.min(area, 100_000) : null,
    solution: q.solution === 'nobat' ? 'nobat' : 'hybrid',
    tier: has(C.equipment, q.tier) ? String(q.tier) : 'standard',
    dayShare: num(q.dayShare, 0.2, 0.8, C.params.dayShare),
  }
}

export function estimate(input: CalcInput, C: any) {
  const { sys, sim, quote, fin } = Engine.run(C, input)
  const inv = sys.inverter
  // Chỉ liệt kê từng trường được phép công khai; không trả nguyên đối tượng của engine.
  return {
    input,
    price: { low: quote.total * (1 - C.priceBand), high: quote.total * (1 + C.priceBand) },
    saveMonth: sim.total.save / 12,
    savePct: (sim.total.save / sim.total.before) * 100,
    payback: fin.payback as number | null,
    irr: fin.irr * 100,
    profit: fin.profit as number,
    year: { before: sim.total.before, after: sim.total.after, gen: sim.total.gen, used: sim.total.used },
    months: sim.months.map((m: any) => ({ before: m.before, after: m.after, save: m.save })),
    system: {
      panels: sys.panels as number,
      kwp: sys.kwp as number,
      area: sys.area as number,
      limited: sys.limited as boolean,
      panel: { brand: sys.panel.brand, wp: sys.panel.wp, tech: sys.panel.tech, eff: sys.panel.eff * 100 },
      inverter: { count: sys.nInv as number, brand: inv.brand, model: inv.model, kw: inv.kw, phase: inv.phase, warranty: inv.warranty },
      battery: {
        count: sys.nBat as number,
        brand: sys.battery.brand,
        model: cleanModel(sys.battery.model),
        kwh: sys.nBat * sys.battery.kwh,
        warranty: sys.battery.warranty,
      },
    },
  }
}

/** Bảng combo theo từng mức tiền điện: Hà Nội, mái tôn, dùng ban ngày 40% (giống file ENOVA_Bang_combo_web.xlsx). */
export function comboRows(C: any) {
  const rows: {
    bill: number
    hybrid: ReturnType<typeof estimate>
    premium: ReturnType<typeof estimate>
    nobat: ReturnType<typeof estimate>
  }[] = []
  for (let bill = C.bill.min; bill <= C.bill.max; bill += C.bill.step) {
    const base = { province: 'Hà Nội', bill, roof: 'ton', roofArea: null, dayShare: C.params.dayShare }
    rows.push({
      bill,
      hybrid: estimate({ ...base, tier: 'standard', solution: 'hybrid' }, C),
      premium: estimate({ ...base, tier: 'premium', solution: 'hybrid' }, C),
      nobat: estimate({ ...base, tier: 'standard', solution: 'nobat' }, C),
    })
  }
  return rows
}

const mil = (n: number) => dec(n / 1e6)
const years = (n: number | null) => (n ? `${dec(n)} năm` : '> 20 năm')

/** Nội dung các ô của một dòng combo, dùng cho cả website và màn xem trước trong admin. */
export function comboCells(e: ReturnType<typeof estimate>) {
  const s = e.system
  return {
    kwp: `${dec(s.kwp, 2)} kWp`,
    panels: `${s.panels} tấm`,
    battery: s.battery.count ? `${s.battery.count} bộ – ${dec(s.battery.kwh)} kWh` : 'Lắp sau',
    inverter: `${s.inverter.count > 1 ? s.inverter.count + ' × ' : ''}${s.inverter.brand} ${s.inverter.model}`,
    price: `${mil(e.price.low)} – ${mil(e.price.high)}`,
    save: `${fmt(e.saveMonth)} đ`,
    payback: years(e.payback),
  }
}
export type ComboCells = ReturnType<typeof comboCells>

function comboTable(C: any) {
  const rows = comboRows(C)
  const tabs = [
    ['hybrid', 'Tiêu chuẩn (Deye) – có pin'],
    ['premium', 'Cao cấp (Sungrow) – có pin'],
    ['nobat', 'Tiêu chuẩn – lắp pin sau'],
  ] as const
  const table = (key: (typeof tabs)[number][0], first: boolean) =>
    `<div class="ev-table-wrap" data-ev-panel="${key}" role="tabpanel" tabindex="0"${first ? '' : ' hidden'}><table class="ev-table"><thead><tr><th scope="col">Tiền điện/tháng</th><th scope="col">Công suất</th><th scope="col">Pin lưu trữ</th><th scope="col">Biến tần</th><th scope="col">Giá trọn gói (triệu đ)</th><th scope="col">Tiết kiệm/tháng</th><th scope="col">Hoàn vốn</th></tr></thead><tbody>${rows
      .map((r) => {
        const c = comboCells(r[key])
        return `<tr><th scope="row">${fmt(r.bill)} đ</th><td>${c.kwp}<small>${c.panels}</small></td><td>${c.battery}</td><td>${esc(c.inverter)}</td><td><b>${c.price}</b></td><td>${c.save}</td><td>${c.payback}</td></tr>`
      })
      .join('')}</tbody></table></div>`
  return `<section class="ev-wrap ev-combo" id="bang-combo"><h2>Bảng combo theo tiền điện</h2><p class="ev-sub">Tính cho Hà Nội, mái tôn, điện dùng ban ngày 40%. Giá tham khảo đã gồm VAT và lắp đặt. Tỉnh, loại mái hoặc thói quen dùng điện khác: dùng công cụ phía trên.</p><div class="ev-tabs" role="tablist" aria-label="Dòng combo">${tabs
    .map(
      ([key, label], i) =>
        `<button type="button" role="tab" class="ev-chip" data-ev-tab="${key}" aria-selected="${i === 0}">${label}</button>`,
    )
    .join('')}</div>${tabs.map(([key], i) => table(key, i === 0)).join('')}</section>`
}

const radios = (name: string, label: string, items: readonly (readonly [string, string, string])[], selected: string) =>
  `<div class="ev-opts" role="radiogroup" aria-label="${label}">${items
    .map(
      ([value, title, sub]) =>
        `<label class="ev-opt"><input type="radio" name="${name}" value="${esc(value)}"${value === selected ? ' checked' : ''}><b>${esc(title)}</b><small>${esc(sub)}</small></label>`,
    )
    .join('')}</div>`

/** HTML của công cụ ước tính. Chỉ chứa nhãn lựa chọn, không chứa giá nhập. */
export function calculatorHtml(C: any) {
  const provinces = C.provinces
    .map((p: any) => {
      const total = p.pvout.reduce((a: number, b: number) => a + b, 0)
      const area = p.note && p.note.includes('+') ? p.note : ''
      return `<option value="${esc(p.name)}" data-sun="${total}" data-area="${esc(area)}">${esc(p.name)}</option>`
    })
    .join('')
  const chips = [2, 3, 5, 7, 10]
    .filter((v) => v * 1e6 >= C.bill.min && v * 1e6 <= C.bill.max)
    .map((v) => `<button type="button" class="ev-chip" data-ev-bill="${v * 1e6}" aria-pressed="false">${v} triệu</button>`)
    .join('')

  return `<div class="ev-wrap ev-grid" data-enova-calc>
<form class="ev-form" data-ev-form novalidate>
<div class="ev-step"><h2><span class="ev-n">1</span>Nơi lắp và tiền điện</h2>
<label class="ev-label" for="ev-province">Tỉnh / thành phố</label><select id="ev-province" name="province">${provinces}</select><p class="ev-hint" data-ev="provHint"></p>
<label class="ev-label" for="ev-bill">Tiền điện trung bình mỗi tháng</label><div class="ev-billval" data-ev="billVal" aria-live="polite"></div>
<input type="range" id="ev-bill" name="bill" min="${C.bill.min}" max="${C.bill.max}" step="${C.bill.step}" value="${C.bill.default}">
<p class="ev-hint">Lấy số trên hóa đơn điện gần nhất.</p><div class="ev-chips" role="group" aria-label="Chọn nhanh tiền điện">${chips}</div></div>
<div class="ev-step"><h2><span class="ev-n">2</span>Mái nhà</h2>
${radios(
  'roof',
  'Loại mái',
  Object.entries(C.roofs).map(([k, r]: [string, any]) => [k, r.label, r.detail] as const),
  'ton',
)}
<label class="ev-label" for="ev-area">Diện tích mái có thể lắp (m²)</label><input type="number" id="ev-area" name="roofArea" inputmode="numeric" min="0" step="1" placeholder="Bỏ trống nếu chưa rõ">
<p class="ev-hint">Phần mái không bị che bóng. Nếu mái nhỏ hơn mức cần, công cụ giảm số tấm pin cho vừa.</p></div>
<div class="ev-step"><h2><span class="ev-n">3</span>Giải pháp và thói quen dùng điện</h2>
${radios('solution', 'Giải pháp', SOLUTIONS, 'hybrid')}
<span class="ev-label">Dòng thiết bị</span>
${radios(
  'tier',
  'Dòng thiết bị',
  Object.entries(C.equipment).map(([k, t]: [string, any]) => [k, t.label, t.detail] as const),
  'standard',
)}
<label class="ev-label" for="ev-day">Điện dùng ban ngày: <span data-ev="dayVal"></span></label><input type="range" id="ev-day" name="dayShare" min="20" max="80" step="5" value="${Math.round(C.params.dayShare * 100)}">
<div class="ev-dayrow"><span>Đi làm cả ngày</span><span>Ở nhà, làm việc tại nhà</span></div></div>
</form>
<aside class="ev-result" aria-live="polite" aria-label="Kết quả ước tính" data-ev="result">
<h2>Giá trọn gói tham khảo (đã gồm VAT, lắp đặt)</h2><div class="ev-price" data-ev="price">Đang tính…</div><p class="ev-note" data-ev="priceNote"></p>
<div class="ev-kpis"><div><strong class="ev-good" data-ev="save">–</strong><span>tiết kiệm mỗi tháng</span></div><div><strong data-ev="pct">–</strong><span>hóa đơn giảm</span></div><div><strong data-ev="payback">–</strong><span>hoàn vốn</span></div></div>
<div class="ev-chart-head"><h3>Hóa đơn 12 tháng sau khi lắp</h3><div class="ev-legend"><span><i class="ev-key-pay"></i>Còn trả EVN</span><span><i class="ev-key-save"></i>Mặt trời trả thay</span></div></div>
<div class="ev-bars" data-ev="bars" role="img"></div><p class="ev-note" data-ev="chartCap"></p>
<dl class="ev-spec" data-ev="spec"></dl><p class="ev-alert" data-ev="alert" role="status" hidden></p>
<div class="ev-cta"><button type="button" class="ev-btn ev-btn-primary" data-ev="openSurvey">Đăng ký khảo sát miễn phí</button><a class="ev-btn ev-btn-ghost" href="tel:+84975766069">Gọi tư vấn</a></div>
<p class="ev-note" data-ev="fine"></p>
</aside>
</div>
<dialog class="ev-dialog" data-ev="survey" aria-labelledby="ev-survey-title"><form method="dialog" data-ev="surveyForm" novalidate>
<h3 id="ev-survey-title">Đăng ký khảo sát</h3><p>Kỹ sư ENOVA sẽ gọi lại để hẹn lịch đo đạc mái và chốt giá. Cấu hình bạn vừa chọn được gửi kèm.</p>
<input name="name" autocomplete="name" placeholder="Họ và tên" aria-label="Họ và tên" maxlength="90">
<input name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" maxlength="20">
<input name="address" autocomplete="street-address" placeholder="Địa chỉ lắp đặt" aria-label="Địa chỉ lắp đặt" maxlength="90">
<input class="ev-honey" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<label class="ev-consent"><input type="checkbox" name="consent"> <span>Tôi đồng ý để ENOVA liên hệ tư vấn theo <a href="/chinh-sach/bao-mat" target="_blank">chính sách bảo mật</a>.</span></label>
<p class="ev-err" data-ev="surveyMsg" role="status"></p>
<div class="ev-row"><button type="submit" class="ev-btn ev-btn-plain" value="cancel">Đóng</button><button type="button" class="ev-btn ev-btn-primary" data-ev="send">Gửi đăng ký</button></div>
</form></dialog>
${comboTable(C)}
<script src="/assets/js/enova-calc.js?v=1" defer></script>`
}
