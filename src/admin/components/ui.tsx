// Các class lấy theo thành phần của TailAdmin.
import { LEAD_STATUS } from '@/modules/leads/status'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export const card = 'rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3'

export const input =
  'h-11 w-full min-w-0 rounded-[10px] border border-gray-300 bg-white px-4 py-2.5 text-sm font-normal text-gray-800 shadow-theme-xs outline-hidden transition-colors placeholder:text-gray-400 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/20 read-only:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-gray-500 dark:focus:border-brand-500/40 dark:read-only:bg-gray-800'

export const textarea = input.replace('h-11 ', '') + ' min-h-24 leading-6'
export const label = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400'
export const checkbox = 'size-5 rounded-md border-gray-300 text-brand-500 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900'

const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium shadow-theme-xs transition disabled:cursor-not-allowed disabled:opacity-60'
export const btn = {
  primary: `${btnBase} bg-brand-500 text-white hover:bg-brand-600`,
  outline: `${btnBase} border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-white/5`,
  danger: `${btnBase} border border-red-300 bg-white text-red-600 hover:bg-red-50 dark:border-red-500/40 dark:bg-transparent dark:text-red-400`,
}

const TONES: Record<string, string> = {
  blue: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400',
  violet: 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300',
  amber: 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
  teal: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
  green: 'bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-500',
  gray: 'bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80',
}

export const Badge = ({ tone = 'gray', children }: { tone?: string; children: React.ReactNode }) => (
  <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', TONES[tone])}>
    {children}
  </span>
)

export const LeadBadge = ({ value }: { value: string }) => (
  <Badge tone={LEAD_STATUS[value]?.tone}>{LEAD_STATUS[value]?.label || value}</Badge>
)

export const fmtDate = (v?: string, time = false) =>
  v
    ? new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        ...(time ? { hour: '2-digit', minute: '2-digit' } : {}),
      }).format(new Date(v))
    : '—'

export const PageHeader = ({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
    <div>
      <h1 className="text-xl font-semibold text-gray-800 dark:text-white/90">{title}</h1>
      {description && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p>}
    </div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </div>
)
