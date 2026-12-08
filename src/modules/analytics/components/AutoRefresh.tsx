'use client'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

// Làm mới số liệu định kỳ, chỉ khi tab đang được xem.
export function AutoRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter()
  useEffect(() => {
    const tick = () => document.visibilityState === 'visible' && router.refresh()
    const timer = setInterval(tick, seconds * 1000)
    return () => clearInterval(timer)
  }, [router, seconds])
  return null
}
