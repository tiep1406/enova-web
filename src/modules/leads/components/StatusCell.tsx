import { LEAD_STATUS } from '@/modules/leads/status'

export const StatusCell = ({ cellData }: { cellData?: string }) => {
  const s = LEAD_STATUS[cellData || ''] || { label: cellData || '—', tone: 'gray' }
  return <span className={`sdx-badge sdx-badge--${s.tone}`}>{s.label}</span>
}
