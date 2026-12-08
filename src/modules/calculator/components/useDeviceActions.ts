/** Thao tác trên bảng thiết bị: sửa, thêm, xóa dòng và tăng giảm giá hàng loạt. */
import { readCell, type CalcSettings } from '@/modules/calculator/settings'

type Change = (mutate: (draft: CalcSettings) => void) => void

export type DeviceActions = ReturnType<typeof useDeviceActions>

export function useDeviceActions(data: CalcSettings, change: Change) {
  type ListKey = 'panels' | 'inverters' | 'batteries'
  const usedBy = (list: ListKey, model: string) => {
    if (list === 'panels') return data.sizing.panel === model ? ['“Chọn cấu hình” (tấm pin dùng để tính)'] : []
    return Object.values(data.equipment).flatMap((t) =>
      list === 'batteries'
        ? t.battery === model
          ? [`dòng ${t.label}`]
          : []
        : Object.values(t.inverters).some((l) => l.includes(model))
          ? [`dòng ${t.label}`]
          : [],
    )
  }
  const editRow = (list: ListKey) => (index: number, key: string, value: unknown) =>
    change((d) => {
      const row = d[list][index] as any
      // Đổi tên model thì cập nhật luôn những chỗ đang dùng model đó.
      if (key === 'model') {
        const from = row.model
        const to = String(value)
        if (list === 'panels' && d.sizing.panel === from) d.sizing.panel = to
        for (const t of Object.values(d.equipment)) {
          if (list === 'batteries' && t.battery === from) t.battery = to
          if (list === 'inverters')
            for (const phase of Object.keys(t.inverters)) t.inverters[phase] = t.inverters[phase].map((m) => (m === from ? to : m))
        }
      }
      row[key] = value
    })
  const removeRow = (list: ListKey) => (index: number) => {
    const model = (data[list][index] as any).model
    const uses = usedBy(list, model)
    if (uses.length)
      return window.alert(
        `Không xóa được “${model}” vì đang được dùng ở: ${uses.join(', ')}.\nHãy chọn model khác ở tab “Chọn cấu hình” trước.`,
      )
    if (window.confirm(`Xóa dòng “${model}”?`))
      change((d) => {
        ;(d[list] as any[]).splice(index, 1)
      })
  }
  const addRow = (list: ListKey) => () =>
    change((d) => {
      const last = (d[list] as any[]).at(-1)
      let model = 'Model mới'
      for (let n = 2; (d[list] as any[]).some((r) => r.model === model); n++) model = `Model mới ${n}`
      ;(d[list] as any[]).push({ ...last, model })
    })
  const bulk = (list: ListKey, key: string) => (answer: string) => {
    if (!Number.isFinite(readCell(answer, 100)) || !/^[+\-*/]/.test(answer.trim())) return window.alert('Gõ dạng +5%, -3% hoặc *1,02.')
    change((d) => {
      for (const row of d[list] as any[]) row[key] = Math.round(readCell(answer, row[key]))
    })
  }
  return { editRow, removeRow, addRow, bulk }
}
