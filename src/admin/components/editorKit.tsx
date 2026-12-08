'use client'
// Phần dùng chung cho các trang sửa giao diện: thông báo lưu, cảnh báo rời trang, nút nhỏ.
import { useEffect, useRef, useState, useTransition } from 'react'
import type { ActionState } from '@/shared/actions'
import { Icon } from './icons'

export const iconBtn =
  'inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5'

export const move = <T,>(list: T[], index: number, step: number) => {
  const copy = [...list]
  const target = index + step
  if (target < 0 || target >= copy.length) return list
  ;[copy[index], copy[target]] = [copy[target], copy[index]]
  return copy
}

export function useSaver() {
  const [dirty, setDirty] = useState(false)
  const [state, setState] = useState<ActionState>({})
  const [pending, start] = useTransition()
  const alertRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => {
    if (state.ok || state.error) alertRef.current?.scrollIntoView({ block: 'nearest' })
  }, [state])

  const run = (action: () => Promise<ActionState>, after?: () => void) => {
    setState({})
    start(async () => {
      const result = await action()
      setState(result)
      if (result.ok) {
        setDirty(false)
        after?.()
      }
    })
  }
  const alerts = (
    <div ref={alertRef} className="scroll-mt-28" aria-live="polite">
      {state.error && (
        <p
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-400"
        >
          {state.error}
        </p>
      )}
      {state.ok && !dirty && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-500"
        >
          <Icon name="check" /> {state.ok}
        </p>
      )}
    </div>
  )
  return { dirty, setDirty, pending, run, alerts }
}
