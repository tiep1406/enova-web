// @ts-nocheck -- giữ nguyên công thức trong file enova-engine.js do ENOVA cung cấp.
// CHỈ dùng ở phía máy chủ: cấu hình đi kèm chứa giá nhập và hệ số lời.
/* ===== ENOVA SOLAR ENGINE – dùng chung cho web và kiểm thử =====
   Mọi con số đầu vào nằm trong CONFIG (xem config.js). Engine chỉ chứa công thức,
   giống hệt file Excel "ENOVA_Combo_Solar_Luu_tru_Ho_gia_dinh.xlsx". */
export const Engine = (() => {
  const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  const r100 = (x) => Math.round(x / 100) * 100

  // Tiền điện (chưa VAT) theo biểu giá bậc thang cho k kWh
  function billOf(C, kwh) {
    return C.tariff.reduce((s, [a, b, p]) => s + Math.min(Math.max(kwh - a, 0), b - a) * p, 0)
  }
  // kWh tương ứng với số tiền chưa VAT
  function kwhOf(C, amount) {
    let cum = 0,
      k = 0
    for (const [a, b, p] of C.tariff) {
      k += Math.min(Math.max((amount - cum) / p, 0), b - a)
      cum += (b - a) * p
    }
    return k
  }

  // Mô phỏng 12 tháng: giống sheet "Tính toán"
  function simulate(C, { province, bill, kwp, usable, dayShare }) {
    const P = C.params,
      prov = C.provinces.find((p) => p.name === province) || C.provinces[0]
    const seas = C.seasonal[prov.region]
    const m = DAYS.map((d, i) => {
      const before = bill * seas[i]
      const kwh = kwhOf(C, before / (1 + P.vatDien))
      const gen = prov.pvout[i] * kwp * P.pr
      const S = gen / d,
        L = kwh / d
      const direct = Math.min(S, L * dayShare)
      const batt = Math.max(0, Math.min((S - direct) * P.eta, usable, L - direct))
      const used = (direct + batt) * d * P.weather
      const after = billOf(C, kwh - used) * (1 + P.vatDien)
      return { before, kwh, gen, used, after, save: before - after }
    })
    const sum = (k) => m.reduce((s, x) => s + x[k], 0)
    const t = { before: sum('before'), after: sum('after'), save: sum('save'), kwh: sum('kwh'), gen: sum('gen'), used: sum('used') }
    return { months: m, total: t }
  }

  // Dòng tiền 20 năm: giống sheet "Dòng tiền"
  function finance(C, capex, save1) {
    const P = C.params
    const cf = [-capex]
    const cum = [-capex]
    for (let y = 1; y <= 20; y++) {
      const prod = y === 1 ? 1 : (1 - P.deg2) * Math.pow(1 - P.degN, y - 2)
      const s = save1 * prod * Math.pow(1 + P.priceGrowth, y - 1)
      cf.push(s)
      cum.push(cum[y - 1] + s)
    }
    let payback = null
    for (let y = 1; y <= 20; y++)
      if (cum[y - 1] < 0 && cum[y] >= 0) {
        payback = y - 1 - cum[y - 1] / cf[y]
        break
      }
    const npvAt = (r) => cf.reduce((s, v, i) => s + v / Math.pow(1 + r, i), 0)
    let lo = -0.99,
      hi = 1.5
    for (let i = 0; i < 100; i++) {
      const mid = (lo + hi) / 2
      npvAt(mid) > 0 ? (lo = mid) : (hi = mid)
    }
    return { cf, cum, payback, irr: (lo + hi) / 2, npv: npvAt(P.disc), profit: cum[20] }
  }

  // Báo giá: giống sheet "BG …" (đơn giá bán = làm tròn 100đ của cost × hệ số)
  function quote(C, sys) {
    const P = C.params,
      M = C.misc,
      k = sys.kwp,
      np = sys.panels,
      three = sys.inverter.phase === '3 pha'
    const roof = C.roofs[sys.roof]
    const L = [
      ['Tấm pin mặt trời', k, sys.panel.costWp * 1000],
      ['Biến tần hybrid', sys.nInv, sys.inverter.cost],
      ['Pin lưu trữ', sys.nBat, sys.battery.cost],
      ['Dây AC', 10, three ? M['Dây AC 3 pha'] : M['Dây AC 1 pha']],
      ['Dây DC', Math.max(60, Math.ceil(k * 6 - 1e-9)), M['Dây DC 4mm 1500V']],
      ['Dây tín hiệu', 20, M['Dây tín hiệu + bọc 1,1mm']],
      ['Giắc MC4', Math.max(4, Math.ceil(k * 0.6 - 1e-9)), M['Giắc MC4 1500VDC']],
      ['Vật tư phụ', 1, M['Vật tư phụ']],
      ['Tủ điện hybrid', k, three ? M['Tủ điện hybrid 3 pha'] : M['Tủ điện hybrid 1 pha']],
      ['Rail mini', np * 3, M['Rail mini']],
      ['Kẹp giữa', np * 3, M['Kẹp giữa']],
      ['Kẹp biên', np + 4, M['Kẹp biên']],
      ['Kết cấu theo loại mái', roof.costPerKwp ? k : 0, roof.costPerKwp],
      ['Vận chuyển, lắp đặt', 1, k * M['Vận chuyển, lắp đặt, cài đặt giám sát']],
    ].map(([name, qty, cost]) => ({
      name,
      qty,
      unit: r100(cost * P.markup),
      get amount() {
        return this.qty * this.unit
      },
    }))
    const pre = L.reduce((s, l) => s + l.amount, 0)
    return { lines: L, pre, vat: pre * P.vatQuote, total: pre * (1 + P.vatQuote) }
  }

  // Chọn cấu hình theo tiền điện + lựa chọn của khách
  function size(C, inp) {
    const S = C.sizing,
      P = C.params
    const kwhMonth = kwhOf(C, inp.bill / (1 + P.vatDien))
    const panel = C.panels.find((p) => p.model === S.panel)
    const roof = C.roofs[inp.roof]
    let panels = Math.max(S.minPanels, Math.round(((kwhMonth / S.kwhPerKwp) * 1000) / panel.wp))
    let limited = false
    if (inp.roofArea) {
      const maxPanels = Math.floor(((inp.roofArea / roof.m2PerKwp) * 1000) / panel.wp)
      if (maxPanels < panels) {
        panels = Math.max(S.minPanels, maxPanels)
        limited = true
      }
    }
    const kwp = (panels * panel.wp) / 1000
    const phase = kwp <= S.maxKwp1Phase ? '1 pha' : '3 pha'
    const fam = C.equipment[inp.tier].inverters[phase].map((m) => C.inverters.find((i) => i.model === m))
    // Chọn biến tần nhỏ nhất đủ tải (DC/AC ≤ maxDcAc và không vượt PV tối đa); không đủ thì ghép 2, 3… bộ
    let inverter = null,
      nInv = 1
    for (let n = 1; n <= 4 && !inverter; n++) {
      inverter = fam.find((i) => n * Math.min(i.kw * S.maxDcAc, i.pvmax) >= kwp) || null
      if (inverter) nInv = n
    }
    if (!inverter) {
      inverter = fam[fam.length - 1]
      nInv = Math.ceil(kwp / Math.min(inverter.kw * S.maxDcAc, inverter.pvmax))
    }
    const battery = C.batteries.find((b) => b.model === C.equipment[inp.tier].battery)
    let nBat = 0
    if (inp.solution === 'hybrid') nBat = Math.max(1, Math.round(((kwhMonth / 30) * (1 - inp.dayShare)) / battery.usable))
    return {
      kwhMonth,
      panel,
      panels,
      kwp,
      limited,
      phase,
      inverter,
      nInv,
      battery,
      nBat,
      usable: nBat * battery.usable,
      roof: inp.roof,
      area: kwp * roof.m2PerKwp,
    }
  }

  function run(C, inp) {
    const sys = size(C, inp)
    const sim = simulate(C, { province: inp.province, bill: inp.bill, kwp: sys.kwp, usable: sys.usable, dayShare: inp.dayShare })
    const q = quote(C, sys)
    const fin = finance(C, q.total, sim.total.save)
    return { sys, sim, quote: q, fin }
  }
  return { billOf, kwhOf, simulate, finance, quote, size, run }
})()
