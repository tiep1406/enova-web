'use client'
/** Nội dung từng tab của màn bảng giá. */
import { card, checkbox, cx, input, label } from '@/admin/components/ui'
import {
  PHASES,
  POWER_PARAMS,
  PRICE_PARAMS,
  TECH_PARAMS,
  UNUSED_MISC,
  type CalcSettings,
  type ParamInfo,
} from '@/modules/calculator/settings'
import { NumberCell, TextCell, show } from './cells'
import { DeviceGrid } from './DeviceGrid'
import { FieldCard } from './FieldCard'
import type { DeviceActions } from './useDeviceActions'

export type TabProps = { data: CalcSettings; applied: CalcSettings; change: (mutate: (draft: CalcSettings) => void) => void }

function fieldBuilders({ data, applied, change }: TabProps) {
  const paramFields = (infos: ParamInfo[]) =>
    infos.map((p) => ({
      key: p.key,
      label: p.label,
      help: p.help,
      node: (
        <NumberCell
          name={p.label}
          percent={p.percent}
          value={data.params[p.key]}
          original={applied.params[p.key]}
          onChange={(v) =>
            change((d) => {
              d.params[p.key] = v
            })
          }
        />
      ),
    }))
  const numberField = (
    key: string,
    title: string,
    value: number,
    original: number,
    set: (d: CalcSettings, v: number) => void,
    help?: string,
    percent?: boolean,
  ) => ({
    key,
    label: title,
    help,
    node: <NumberCell name={title} percent={percent} value={value} original={original} onChange={(v) => change((d) => set(d, v))} />,
  })
  return { paramFields, numberField }
}

export function EquipmentTab({ data, applied, devices }: TabProps & { devices: DeviceActions }) {
  const { editRow, removeRow, addRow, bulk } = devices
  return (
    <>
      <DeviceGrid
        title="Biến tần"
        list={data.inverters}
        original={applied.inverters}
        onChange={editRow('inverters')}
        onRemove={removeRow('inverters')}
        blank={addRow('inverters')}
        priceKey={{ key: 'cost', apply: bulk('inverters', 'cost') }}
        hint="Biến tần mới thêm chỉ được dùng sau khi bạn đánh dấu nó ở tab “Chọn cấu hình”."
        columns={[
          { key: 'model', title: 'Model', type: 'text', width: '250px' },
          { key: 'cost', title: 'Giá nhập (đ)', type: 'number', width: '140px' },
          { key: 'brand', title: 'Hãng', type: 'text', width: '110px' },
          { key: 'kw', title: 'kW', type: 'number', width: '80px' },
          { key: 'phase', title: 'Pha', type: 'phase', width: '90px' },
          { key: 'pvmax', title: 'PV tối đa (kWp)', type: 'number', width: '110px' },
          { key: 'warranty', title: 'Bảo hành (năm)', type: 'number', width: '100px' },
          { key: 'type', title: 'Loại', type: 'text', width: '170px' },
        ]}
      />
      <DeviceGrid
        title="Pin lưu trữ"
        list={data.batteries}
        original={applied.batteries}
        onChange={editRow('batteries')}
        onRemove={removeRow('batteries')}
        blank={addRow('batteries')}
        priceKey={{ key: 'cost', apply: bulk('batteries', 'cost') }}
        columns={[
          { key: 'model', title: 'Model', type: 'text', width: '250px' },
          { key: 'cost', title: 'Giá nhập (đ/bộ)', type: 'number', width: '140px' },
          { key: 'brand', title: 'Hãng', type: 'text', width: '110px' },
          { key: 'kwh', title: 'Dung lượng (kWh)', type: 'number', width: '110px' },
          { key: 'usable', title: 'Dùng được (kWh)', type: 'number', width: '110px' },
          { key: 'warranty', title: 'Bảo hành (năm)', type: 'number', width: '100px' },
          { key: 'type', title: 'Loại', type: 'text', width: '170px' },
        ]}
      />
      <DeviceGrid
        title="Tấm pin"
        list={data.panels}
        original={applied.panels}
        onChange={editRow('panels')}
        onRemove={removeRow('panels')}
        blank={addRow('panels')}
        priceKey={{ key: 'costWp', apply: bulk('panels', 'costWp') }}
        columns={[
          { key: 'model', title: 'Model', type: 'text', width: '200px' },
          { key: 'costWp', title: 'Giá nhập (đ/Wp)', type: 'number', width: '130px' },
          { key: 'brand', title: 'Hãng', type: 'text', width: '120px' },
          { key: 'wp', title: 'Công suất (Wp)', type: 'number', width: '110px' },
          { key: 'eff', title: 'Hiệu suất', type: 'percent', width: '100px' },
          { key: 'tech', title: 'Công nghệ', type: 'text', width: '180px' },
        ]}
      />
    </>
  )
}

export function MaterialsTab(props: TabProps) {
  const { data, applied, change } = props
  const { numberField } = fieldBuilders(props)
  return (
    <>
      <FieldCard
        title="Giá nhập vật tư và công lắp đặt (đ)"
        items={Object.keys(data.misc)
          .filter((k) => !UNUSED_MISC.includes(k))
          .map((k) =>
            numberField(k, k, data.misc[k], applied.misc[k], (d, v) => {
              d.misc[k] = v
            }),
          )}
      />
      {Object.entries(data.roofs).map(([key, roof]) => (
        <FieldCard
          key={key}
          title={roof.label}
          items={[
            numberField(
              `${key}-cost`,
              `${roof.label}: chi phí kết cấu mỗi kWp (đ)`,
              roof.costPerKwp,
              applied.roofs[key].costPerKwp,
              (d, v) => {
                d.roofs[key].costPerKwp = v
              },
            ),
            numberField(`${key}-m2`, `${roof.label}: diện tích cho mỗi kWp (m²)`, roof.m2PerKwp, applied.roofs[key].m2PerKwp, (d, v) => {
              d.roofs[key].m2PerKwp = v
            }),
            {
              key: `${key}-detail`,
              label: 'Mô tả hiện cho khách',
              node: (
                <TextCell
                  value={roof.detail}
                  name={`${roof.label}: mô tả`}
                  onChange={(v) =>
                    change((d) => {
                      d.roofs[key].detail = v
                    })
                  }
                />
              ),
            },
          ]}
        />
      ))}
    </>
  )
}

export function PricingTab(props: TabProps) {
  const { data, applied } = props
  const { paramFields, numberField } = fieldBuilders(props)
  return (
    <>
      <FieldCard
        title="Giá bán"
        items={[
          ...paramFields(PRICE_PARAMS),
          numberField(
            'priceBand',
            'Biên độ khoảng giá (±)',
            data.priceBand,
            applied.priceBand,
            (d, v) => {
              d.priceBand = v
            },
            'Giá hiện cho khách là một khoảng quanh giá tính được.',
            true,
          ),
        ]}
      />
      <FieldCard
        title="Các mức tiền điện của bảng combo và thanh trượt (đ/tháng)"
        items={(
          [
            ['min', 'Mức thấp nhất'],
            ['max', 'Mức cao nhất'],
            ['step', 'Bước nhảy'],
            ['default', 'Mức chọn sẵn'],
          ] as const
        ).map(([k, title]) =>
          numberField(k, title, data.bill[k], applied.bill[k], (d, v) => {
            d.bill[k] = v
          }),
        )}
      />
    </>
  )
}

export function TariffTab(props: TabProps) {
  const { data, applied, change } = props
  const { paramFields } = fieldBuilders(props)
  return (
    <>
      <section className={cx(card, 'p-4')}>
        <h3 className="mb-3 text-sm font-semibold text-gray-800 dark:text-white/90">Biểu giá điện bậc thang (chưa VAT)</h3>
        <div className="max-w-xl space-y-2">
          {data.tariff.map((row, i) => {
            const last = i === data.tariff.length - 1
            return (
              <div key={i} className="grid grid-cols-[90px_1fr_1fr] items-start gap-2">
                <span className="pt-2.5 text-sm text-gray-600 dark:text-gray-300">Bậc {i + 1}</span>
                {last ? (
                  <span className="pt-2.5 text-sm text-gray-500">trên {show(i ? data.tariff[i - 1][1] : 0)} kWh</span>
                ) : (
                  <NumberCell
                    name={`Bậc ${i + 1}: đến kWh`}
                    value={row[1]}
                    original={applied.tariff[i]?.[1]}
                    onChange={(v) =>
                      change((d) => {
                        d.tariff[i][1] = v
                        if (d.tariff[i + 1]) d.tariff[i + 1][0] = v
                      })
                    }
                  />
                )}
                <NumberCell
                  name={`Bậc ${i + 1}: đơn giá`}
                  value={row[2]}
                  original={applied.tariff[i]?.[2]}
                  onChange={(v) =>
                    change((d) => {
                      d.tariff[i][2] = v
                    })
                  }
                />
              </div>
            )
          })}
          <p className="text-xs text-gray-500">Cột giữa: bậc áp dụng đến bao nhiêu kWh. Cột phải: đơn giá (đ/kWh).</p>
        </div>
      </section>
      <FieldCard title="Thuế" items={paramFields(POWER_PARAMS)} />
    </>
  )
}

export function ConfigurationTab(props: TabProps) {
  const { data, applied, change } = props
  const { numberField } = fieldBuilders(props)
  return (
    <>
      <FieldCard
        title="Cách chọn công suất"
        items={[
          {
            key: 'panel',
            label: 'Tấm pin dùng để tính',
            node: (
              <select
                className={input}
                value={data.sizing.panel}
                aria-label="Tấm pin dùng để tính"
                onChange={(e) =>
                  change((d) => {
                    d.sizing.panel = e.target.value
                  })
                }
              >
                {data.panels.map((p) => (
                  <option key={p.model}>{p.model}</option>
                ))}
              </select>
            ),
          },
          numberField('kwhPerKwp', 'Mỗi kWp đáp ứng (kWh dùng/tháng)', data.sizing.kwhPerKwp, applied.sizing.kwhPerKwp, (d, v) => {
            d.sizing.kwhPerKwp = v
          }),
          numberField('minPanels', 'Số tấm tối thiểu', data.sizing.minPanels, applied.sizing.minPanels, (d, v) => {
            d.sizing.minPanels = v
          }),
          numberField(
            'maxKwp1Phase',
            'Dùng biến tần 1 pha tối đa đến (kWp)',
            data.sizing.maxKwp1Phase,
            applied.sizing.maxKwp1Phase,
            (d, v) => {
              d.sizing.maxKwp1Phase = v
            },
          ),
          numberField('maxDcAc', 'Tỷ lệ DC/AC tối đa của biến tần', data.sizing.maxDcAc, applied.sizing.maxDcAc, (d, v) => {
            d.sizing.maxDcAc = v
          }),
        ]}
      />
      {Object.entries(data.equipment).map(([key, tier]) => (
        <section key={key} className={cx(card, 'p-4')} data-tier={key}>
          <h3 className="mb-3 text-sm font-semibold text-gray-800 dark:text-white/90">Dòng {tier.label}</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <span className={label}>Mô tả hiện cho khách</span>
              <TextCell
                value={tier.detail}
                name={`${tier.label}: mô tả`}
                onChange={(v) =>
                  change((d) => {
                    d.equipment[key].detail = v
                  })
                }
              />
            </div>
            <div>
              <span className={label}>Pin lưu trữ</span>
              <select
                className={input}
                value={tier.battery}
                aria-label={`${tier.label}: pin lưu trữ`}
                onChange={(e) =>
                  change((d) => {
                    d.equipment[key].battery = e.target.value
                  })
                }
              >
                {data.batteries.map((b) => (
                  <option key={b.model}>{b.model}</option>
                ))}
              </select>
            </div>
            {PHASES.map((phase) => (
              <fieldset key={phase}>
                <legend className={label}>Biến tần {phase} được dùng</legend>
                <div className="space-y-1.5">
                  {data.inverters
                    .filter((v) => v.phase === phase)
                    .map((v) => (
                      <label key={v.model} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          className={checkbox}
                          checked={tier.inverters[phase].includes(v.model)}
                          onChange={(e) =>
                            change((d) => {
                              const l = d.equipment[key].inverters[phase]
                              d.equipment[key].inverters[phase] = e.target.checked ? [...l, v.model] : l.filter((m) => m !== v.model)
                            })
                          }
                        />
                        {v.brand} {v.model} <span className="text-gray-400">({show(v.kw)} kW)</span>
                      </label>
                    ))}
                </div>
              </fieldset>
            ))}
          </div>
        </section>
      ))}
      <p className="text-xs text-gray-500">
        Công thức tự chọn biến tần nhỏ nhất đủ tải trong các model được đánh dấu; không đủ thì ghép nhiều bộ.
      </p>
    </>
  )
}

export function TechnicalTab(props: TabProps) {
  const { paramFields } = fieldBuilders(props)
  return <FieldCard title="Hệ số tính sản lượng, tiết kiệm và hoàn vốn" items={paramFields(TECH_PARAMS)} />
}
