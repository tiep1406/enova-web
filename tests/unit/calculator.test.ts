import assert from 'node:assert/strict'
import fs from 'node:fs'
import { describe, it } from 'node:test'

import { Engine } from '@/modules/calculator/engine'
import { normalizeCalc, pickEditable, readCell } from '@/modules/calculator/settings'
import { comboRows, estimate, parseInput } from '@/modules/calculator/view'

const sample = JSON.parse(fs.readFileSync('config/calculator.defaults.example.json', 'utf8'))
const settings = () => pickEditable(sample)

describe('ô nhập số kiểu bảng tính', () => {
  const cases: [string, number, number][] = [
    ['1250000', 0, 1250000],
    ['1.250.000', 0, 1250000],
    ['1.250,5', 0, 1250.5],
    ['1,1', 0, 1.1],
    ['=1200000*1,05', 0, 1260000],
    ['=(2+3)*4-1', 0, 19],
    ['*1,1', 1000000, 1100000],
    ['+50000', 1000000, 1050000],
    ['+5%', 1000000, 1050000],
    ['-10%', 200, 180],
  ]
  for (const [text, current, expected] of cases) {
    it(`"${text}" với giá trị hiện tại ${current} cho ${expected}`, () => assert.equal(readCell(text, current), expected))
  }
  it('từ chối chữ, công thức sai, chia cho 0 và mã lệnh', () => {
    for (const bad of ['abc', '=alert(1)', '=process.exit()', '5*', '=1/0', '=(2+3', '']) assert.ok(Number.isNaN(readCell(bad, 10)), bad)
  })
})

describe('kiểm tra bảng giá', () => {
  it('chấp nhận số liệu mẫu', () => assert.doesNotThrow(() => normalizeCalc(settings(), settings())))

  it('từ chối hệ số lời dưới 1', () => {
    const bad = settings()
    bad.params.markup = 0.5
    assert.throws(() => normalizeCalc(bad, settings()), /Bảng giá:/)
  })

  it('từ chối cấu hình trỏ tới model không tồn tại', () => {
    const bad = settings()
    bad.inverters = bad.inverters.slice(1)
    assert.throws(() => normalizeCalc(bad, settings()), /không còn trong danh sách/)
  })
})

describe('công cụ ước tính', () => {
  it('bảng combo đủ mọi mức tiền điện và giá tăng theo mức', () => {
    const rows = comboRows(sample)
    assert.equal(rows.length, (sample.bill.max - sample.bill.min) / sample.bill.step + 1)
    for (let i = 1; i < rows.length; i++) assert.ok(rows[i].hybrid.price.low >= rows[i - 1].hybrid.price.low)
  })

  it('không trả giá nhập hay hệ số lời ra ngoài', () => {
    const result = JSON.stringify(estimate(parseInput({}, sample), sample))
    assert.doesNotMatch(result, /"cost"|costWp|costPerKwp|markup/)
  })

  it('đưa dữ liệu khách gửi về khoảng hợp lệ', () => {
    const input = parseInput({ bill: 1, roof: '__proto__', tier: 'x', province: 'không có' }, sample)
    assert.equal(input.bill, sample.bill.min)
    assert.equal(input.roof, 'ton')
    assert.equal(input.tier, 'standard')
  })

  it('báo giá bằng tổng các hạng mục cộng VAT', () => {
    const input = parseInput({ bill: 3000000 }, sample)
    const quote = Engine.quote(sample, Engine.size(sample, input))
    const sum = quote.lines.reduce((s: number, l: any) => s + l.qty * l.unit, 0)
    assert.ok(Math.abs(sum - quote.pre) < 1)
    assert.ok(Math.abs(quote.total - quote.pre * (1 + sample.params.vatQuote)) < 1)
  })
})
