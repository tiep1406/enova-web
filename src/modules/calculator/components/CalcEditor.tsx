'use client'
// Màn "Bảng giá công cụ tính": sửa số liệu đầu vào như bảng tính, bảng combo tự tính lại.
import { useState } from 'react'

import { Icon } from '@/admin/components/icons'
import { btn, card, cx } from '@/admin/components/ui'
import { ComboPreview } from './ComboPreview'
import { HistoryDialog } from './HistoryDialog'
import { ConfigurationTab, EquipmentTab, MaterialsTab, PricingTab, TariffTab, TechnicalTab } from './tabs'
import { useCalcDraft, type CalcInitial } from './useCalcDraft'
import { useDeviceActions } from './useDeviceActions'

const TABS = [
  ['thiet-bi', 'Giá thiết bị'],
  ['vat-tu', 'Vật tư & lắp đặt'],
  ['gia-ban', 'Giá bán & bảng combo'],
  ['gia-dien', 'Giá điện'],
  ['cau-hinh', 'Chọn cấu hình'],
  ['ky-thuat', 'Thông số kỹ thuật'],
] as const

export function CalcEditor({ initial }: { initial: CalcInitial }) {
  const editor = useCalcDraft(initial)
  const {
    data,
    applied,
    change,
    custom,
    dirty,
    message,
    busy,
    alerts,
    preview,
    versions,
    apply,
    discard,
    send,
    openVersions,
    changedCells,
    bigMoves,
  } = editor
  const { loading, invalid } = preview
  const devices = useDeviceActions(data, change)
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('thiet-bi')
  const props = { data, applied, change }

  return (
    <div className="space-y-4 pb-2" data-calc-editor>
      <div ref={alerts} className="scroll-mt-28 space-y-2" aria-live="polite">
        {message.error && (
          <p
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-400"
          >
            {message.error}
          </p>
        )}
        {message.ok && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-500"
          >
            <Icon name="check" /> {message.ok}
          </p>
        )}
      </div>
      <p className="rounded-xl border border-orange-300 bg-orange-50 px-4 py-3 text-sm text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300">
        Màn này có <b>giá nhập và hệ số lời</b>, chỉ quản trị viên xem được.{' '}
        {custom ? 'Website đang dùng bảng giá đã sửa trong admin.' : 'Website đang dùng số liệu gốc theo file Excel.'}
      </p>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Ô số dùng như Excel: gõ <code>1250000</code>, công thức <code>=1200000*1,05</code>, hoặc tính trên số đang có: <code>*1,1</code>{' '}
        <code>+50000</code> <code>+5%</code>. Nhấn Enter để tính. Ô màu vàng là ô đã đổi so với giá đang chạy.
      </p>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Nhóm số liệu">
        {TABS.map(([key, text]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={cx(
              'rounded-full border px-4 py-2 text-sm font-medium',
              tab === key
                ? 'border-brand-500 bg-brand-500 text-white'
                : 'border-gray-300 bg-white text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300',
            )}
            onClick={() => setTab(key)}
          >
            {text}
          </button>
        ))}
      </div>

      {tab === 'thiet-bi' && <EquipmentTab {...props} devices={devices} />}
      {tab === 'vat-tu' && <MaterialsTab {...props} />}
      {tab === 'gia-ban' && <PricingTab {...props} />}
      {tab === 'gia-dien' && <TariffTab {...props} />}
      {tab === 'cau-hinh' && <ConfigurationTab {...props} />}
      {tab === 'ky-thuat' && <TechnicalTab {...props} />}

      <ComboPreview {...preview} />

      <div className={cx(card, 'sticky bottom-3 z-10 flex flex-wrap items-center gap-2 bg-white p-4 dark:bg-gray-900')}>
        <button type="button" className={btn.primary} disabled={!dirty || busy || loading || Boolean(invalid)} onClick={apply}>
          {busy ? 'Đang lưu…' : 'Áp dụng lên web'}
        </button>
        <button
          type="button"
          className={btn.outline}
          disabled={!dirty || busy}
          onClick={() => window.confirm('Bỏ mọi số đã sửa, quay về giá đang chạy?') && discard()}
        >
          Bỏ thay đổi
        </button>
        <button type="button" className={cx(btn.outline, 'max-sm:hidden')} onClick={openVersions}>
          Lịch sử
        </button>
        <a className={cx(btn.outline, 'max-sm:hidden')} href="/cong-cu/tinh-tiet-kiem-dien" target="_blank" rel="noreferrer">
          <Icon name="external" /> Xem trên web
        </a>
        {custom && (
          <button
            type="button"
            className={cx(btn.outline, 'max-sm:hidden sm:ml-auto')}
            disabled={busy}
            onClick={() =>
              window.confirm('Quay về số liệu gốc theo file Excel? Website đổi ngay.') && send(null, 'Đã quay về số liệu gốc.')
            }
          >
            Về số liệu gốc
          </button>
        )}
        {dirty && !invalid && (
          <span className="w-full text-xs text-orange-600 dark:text-orange-300">
            Chưa áp dụng. {changedCells} ô trong bảng combo sẽ thay đổi{bigMoves ? `, trong đó ${bigMoves} mức giá đổi hơn 20%` : ''}.
          </span>
        )}
      </div>

      {versions && <HistoryDialog versions={versions} onClose={editor.closeVersions} onPick={editor.loadVersion} />}
    </div>
  )
}
