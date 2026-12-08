// Giao diện công cụ ước tính ENOVA. Mọi phép tính và giá nằm ở máy chủ (/api/uoc-tinh).
(() => {
  const root = document.querySelector('[data-enova-calc]')
  if (!root) return
  const $ = (name) => document.querySelector(`[data-ev="${name}"]`)
  const form = root.querySelector('[data-ev-form]')
  const fields = form.elements
  const fmt = (n) => Math.round(n).toLocaleString('vi-VN')
  const dec = (n, d = 1) => n.toLocaleString('vi-VN', { maximumFractionDigits: d })
  const mil = (n) => dec(n / 1e6) + ' triệu'
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
  const checked = (name) => form.querySelector(`input[name="${name}"]:checked`)
  const labelOf = (name) => checked(name).parentElement.querySelector('b').textContent

  let last = null
  let timer = 0
  let seq = 0

  const read = () => ({
    province: fields.province.value,
    bill: Number(fields.bill.value),
    roof: checked('roof').value,
    roofArea: Number(fields.roofArea.value) || null,
    solution: checked('solution').value,
    tier: checked('tier').value,
    dayShare: Number(fields.dayShare.value) / 100,
  })

  function labels() {
    const bill = Number(fields.bill.value)
    $('billVal').innerHTML = `${fmt(bill)} <span>đ/tháng</span>`
    $('dayVal').textContent = fields.dayShare.value + '%'
    const opt = fields.province.selectedOptions[0]
    $('provHint').textContent = `Bức xạ khoảng ${fmt(Number(opt.dataset.sun))} kWh/kWp mỗi năm` + (opt.dataset.area ? `, áp dụng cho địa bàn ${opt.dataset.area}` : '')
    root.querySelectorAll('[data-ev-bill]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.evBill) === bill)))
  }

  function show(r) {
    const s = r.system
    $('price').innerHTML = `${mil(r.price.low)}<span class="ev-sep">–</span>${mil(r.price.high)}`
    $('priceNote').textContent = `${labelOf('roof')} tại ${r.input.province}. Giá chốt sau khảo sát thực tế.`
    $('save').textContent = fmt(r.saveMonth) + ' đ'
    $('pct').textContent = Math.round(r.savePct) + '%'
    $('payback').textContent = r.payback ? dec(r.payback) + ' năm' : '> 20 năm'

    const max = Math.max(...r.months.map((m) => m.before))
    $('bars').innerHTML = r.months
      .map((m, i) => `<div class="ev-bar" title="Tháng ${i + 1}: trước ${fmt(m.before)} đ, sau ${fmt(m.after)} đ"><i class="ev-key-save" style="height:${((m.save / max) * 100).toFixed(1)}%"></i><i class="ev-key-pay" style="height:${((m.after / max) * 100).toFixed(1)}%"></i><span>T${i + 1}</span></div>`)
      .join('')
    $('bars').setAttribute('aria-label', `Tiền điện cả năm từ ${fmt(r.year.before)} đ giảm còn ${fmt(r.year.after)} đ`)
    $('chartCap').textContent = `Cả năm: ${fmt(r.year.before)} đ → còn ${fmt(r.year.after)} đ. Lợi nhuận 20 năm sau khi trừ vốn khoảng ${mil(r.profit)} đồng.`

    const inv = s.inverter
    const bat = s.battery
    const rows = [
      ['Tấm pin', `${s.panels} tấm ${s.panel.brand} ${s.panel.wp}Wp = ${dec(s.kwp, 2)} kWp`, `${s.panel.tech}, hiệu suất ${dec(s.panel.eff, 2)}%`],
      ['Biến tần', `${inv.count > 1 ? inv.count + ' × ' : ''}${inv.brand} ${inv.model}`, `Hybrid ${inv.kw} kW ${inv.phase}, bảo hành ${inv.warranty} năm`],
      ['Pin lưu trữ', bat.count ? `${bat.count} bộ ${bat.brand} ${dec(bat.kwh)} kWh` : 'Chưa lắp (gắn thêm sau)', bat.count ? `Lithium ${bat.model}, bảo hành ${bat.warranty} năm` : 'Biến tần hybrid hỗ trợ lắp pin sau'],
      ['Mái cần', `khoảng ${fmt(s.area)} m²`, checked('roof').parentElement.querySelector('small').textContent],
      ['Sản lượng', `${fmt(r.year.gen)} kWh/năm`, `Nhà dùng được ${fmt(r.year.used)} kWh, không phát ngược lên lưới`],
    ]
    $('spec').innerHTML = rows.map(([a, b, c]) => `<div><dt>${a}</dt><dd>${esc(b)}<small>${esc(c)}</small></dd></div>`).join('')

    const alert = $('alert')
    alert.hidden = !s.limited
    alert.textContent = s.limited ? `Mái ${fmt(r.input.roofArea)} m² không đủ cho cấu hình theo tiền điện, nên hệ được thu nhỏ còn ${s.panels} tấm (${dec(s.kwp, 2)} kWp), cần khoảng ${fmt(s.area)} m². Kỹ sư sẽ kiểm tra khi khảo sát.` : ''
    $('fine').textContent = `IRR khoảng ${dec(r.irr)}%/năm. Số liệu tham khảo theo mô hình tính, không phải báo giá chính thức.`
  }

  async function update() {
    const mine = ++seq
    try {
      const res = await fetch('/api/uoc-tinh', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(read()) })
      const data = await res.json()
      if (mine !== seq) return
      if (!res.ok) throw new Error(data.error || 'Không tính được.')
      last = data
      show(data)
      $('result').classList.remove('ev-loading')
    } catch (err) {
      if (mine !== seq) return
      last = null
      $('result').classList.remove('ev-loading')
      $('price').textContent = 'Chưa tính được'
      $('priceNote').textContent = 'Vui lòng kiểm tra kết nối rồi đổi một lựa chọn để thử lại.'
    }
  }

  function schedule() {
    labels()
    $('result').classList.add('ev-loading')
    clearTimeout(timer)
    seq++ // bỏ kết quả của yêu cầu cũ đang chờ
    timer = setTimeout(update, 220)
  }

  form.addEventListener('input', schedule)
  form.addEventListener('submit', (e) => e.preventDefault())
  root.querySelectorAll('[data-ev-bill]').forEach((b) => b.addEventListener('click', () => { fields.bill.value = b.dataset.evBill; schedule() }))

  document.querySelectorAll('[data-ev-tab]').forEach((tab) =>
    tab.addEventListener('click', () => {
      document.querySelectorAll('[data-ev-tab]').forEach((t) => t.setAttribute('aria-selected', String(t === tab)))
      document.querySelectorAll('[data-ev-panel]').forEach((p) => { p.hidden = p.dataset.evPanel !== tab.dataset.evTab })
    }),
  )

  // Đăng ký khảo sát: lưu vào mục Khách đăng ký trong trang quản trị.
  const dialog = $('survey')
  const survey = $('surveyForm')
  const say = (text, ok) => { $('surveyMsg').textContent = text; $('surveyMsg').classList.toggle('ev-ok', Boolean(ok)) }
  $('openSurvey').addEventListener('click', () => { say(''); dialog.showModal(); survey.elements.name.focus() })
  $('send').addEventListener('click', async () => {
    const f = survey.elements
    const name = f.name.value.trim()
    const phone = f.phone.value.replace(/[\s.]/g, '')
    if (name.length < 2) { say('Vui lòng nhập họ tên.'); f.name.focus(); return }
    if (!/^0\d{9,10}$/.test(phone)) { say('Nhập số điện thoại 10–11 số, bắt đầu bằng 0.'); f.phone.focus(); return }
    if (!f.consent.checked) { say('Vui lòng đồng ý với chính sách bảo mật.'); return }
    if (!last) { say('Chưa có kết quả ước tính, vui lòng thử lại.'); return }
    const s = last.system
    const i = last.input
    const message = [
      `Tiền điện: ${fmt(i.bill)} đ/tháng; ban ngày ${Math.round(i.dayShare * 100)}%`,
      `Mái: ${labelOf('roof')}${i.roofArea ? ` – ${i.roofArea} m²` : ''}`,
      `Giải pháp: ${labelOf('solution')} – ${labelOf('tier')}`,
      `Cấu hình: ${s.panels} tấm (${dec(s.kwp, 2)} kWp), ${s.inverter.count > 1 ? s.inverter.count + ' × ' : ''}${s.inverter.brand} ${s.inverter.model}, ${s.battery.count} bộ pin`,
      `Giá tham khảo: ${mil(last.price.low)} – ${mil(last.price.high)}`,
    ].join('\n')
    $('send').disabled = true
    say('Đang gửi…', true)
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, phone, location: [f.address.value.trim(), i.province].filter(Boolean).join(', '), type: 'Ước tính hộ gia đình', message, source: 'uoc-tinh', consent: 'on', website: f.website.value }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Chưa gửi được.')
      say('✓ Đã nhận đăng ký. ENOVA sẽ gọi lại cho bạn.', true)
      survey.reset()
    } catch (err) {
      say(err.message || 'Chưa gửi được, vui lòng gọi hotline.')
    } finally {
      $('send').disabled = false
    }
  })

  labels()
  update()
})()
