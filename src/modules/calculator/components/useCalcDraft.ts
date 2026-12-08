/** Trạng thái của màn bảng giá: số đang sửa, bảng tính thử, lưu và lịch sử. */
import { useEffect, useRef, useState } from 'react'

import {
  calcVersionsAction,
  previewCalcAction,
  saveCalcAction,
  type Breakdown,
  type ComboKey,
  type PreviewRow,
} from '@/modules/calculator/actions'
import type { CalcSettings } from '@/modules/calculator/settings'
import { CELLS, COMBOS } from './ComboPreview'
import type { CalcVersion } from './HistoryDialog'

export type CalcInitial = { settings: CalcSettings; hash: string; custom: boolean }

export function useCalcDraft(initial: CalcInitial) {
  const [applied, setApplied] = useState(initial.settings)
  const [data, setData] = useState(initial.settings)
  const [hash, setHash] = useState(initial.hash)
  const [custom, setCustom] = useState(initial.custom)
  const [combo, setCombo] = useState<ComboKey>('hybrid')
  const [focusBill, setFocusBill] = useState(initial.settings.bill.default)
  const [rows, setRows] = useState<PreviewRow[]>([])
  const [detail, setDetail] = useState<Breakdown | null>(null)
  const [invalid, setInvalid] = useState('')
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<{ ok?: string; error?: string }>({})
  const [busy, setBusy] = useState(false)
  const [versions, setVersions] = useState<CalcVersion[] | null>(null)
  const alerts = useRef<HTMLDivElement>(null)

  const dirty = JSON.stringify(data) !== JSON.stringify(applied)

  // Tính lại bảng xem trước mỗi khi số liệu đổi.
  useEffect(() => {
    let live = true
    setLoading(true)
    const timer = setTimeout(async () => {
      const res = await previewCalcAction(data, { bill: focusBill, key: combo })
      if (!live) return
      setLoading(false)
      if (res.ok) {
        setRows(res.rows)
        setDetail(res.detail)
        setInvalid('')
      } else setInvalid(res.error)
    }, 400)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [data, focusBill, combo, applied])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const change = (mutate: (draft: CalcSettings) => void) => {
    setData((old) => {
      const next = structuredClone(old)
      mutate(next)
      return next
    })
    setMessage({})
  }

  // ---------- Lưu ----------
  const changedCells = rows.reduce(
    (n, r) => n + COMBOS.reduce((m, [k]) => m + (r.old ? CELLS.filter(([c]) => r.cells[k][c] !== r.old![k][c]).length : CELLS.length), 0),
    0,
  )
  const bigMoves = rows.reduce(
    (n, r) =>
      n +
      COMBOS.filter(([k]) => {
        const [a, b] = [r.cells[k].price, r.old?.[k].price].map((t) => parseFloat(String(t).replace(/\./g, '').replace(',', '.')))
        return Number.isFinite(b) && Math.abs(a - b) / b > 0.2
      }).length,
    0,
  )

  const finish = (settings: CalcSettings, nextHash: string, isCustom: boolean, ok: string) => {
    setApplied(settings)
    setData(settings)
    setHash(nextHash)
    setCustom(isCustom)
    setMessage({ ok })
  }
  const send = async (settings: CalcSettings | null, ok: string) => {
    setBusy(true)
    setMessage({})
    try {
      let res = await saveCalcAction(settings, hash)
      if (!res.ok && res.conflict && window.confirm(`${res.error}\n\nBấm OK để GHI ĐÈ, hoặc Cancel để dừng lại.`))
        res = await saveCalcAction(settings, hash, true)
      if (res.ok) finish(res.settings, res.hash, settings !== null, ok)
      else setMessage({ error: res.error })
    } catch {
      setMessage({ error: 'Không kết nối được máy chủ. Số bạn đã sửa vẫn còn trên màn hình.' })
    } finally {
      setBusy(false)
      alerts.current?.scrollIntoView({ block: 'nearest' })
    }
  }
  const apply = () => {
    const warning = bigMoves ? `\n\n⚠ Có ${bigMoves} mức giá thay đổi hơn 20%. Hãy kiểm tra lại để chắc không gõ nhầm.` : ''
    if (
      window.confirm(
        `Áp dụng bảng giá mới lên website?\n${changedCells} ô trong bảng combo sẽ thay đổi. Công cụ ước tính cũng tính theo số mới.${warning}`,
      )
    )
      void send(data, 'Đã áp dụng. Website đang dùng bảng giá mới.')
  }
  const openVersions = async () => {
    const res = await calcVersionsAction()
    if (res.ok) setVersions(res.versions)
    else setMessage({ error: res.error })
  }

  /** Nạp một bản cũ vào màn hình; chưa đổi gì trên web cho tới khi áp dụng. */
  const loadVersion = (settings: CalcSettings) => {
    setData(settings)
    setVersions(null)
    setMessage({ ok: 'Đã nạp bản cũ vào màn này. Xem bảng tính thử rồi bấm “Áp dụng lên web” nếu muốn dùng lại.' })
  }
  const discard = () => setData(applied)

  return {
    data,
    applied,
    custom,
    change,
    dirty,
    message,
    busy,
    alerts,
    preview: { rows, detail, combo, onCombo: setCombo, focusBill, onFocusBill: setFocusBill, loading, invalid },
    versions,
    openVersions,
    closeVersions: () => setVersions(null),
    loadVersion,
    apply,
    discard,
    send,
    changedCells,
    bigMoves,
  }
}
