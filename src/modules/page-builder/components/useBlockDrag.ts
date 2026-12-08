/** Kéo thả khối ngay trên bản xem trước bằng nút nắm của thanh công cụ. */
import { blockOf, moveBlock } from './canvas'

type Options = {
  canvas: () => HTMLElement | null
  frame: () => HTMLIFrameElement | null
  block: HTMLElement | null
  scale: number
  frameWidth: number
  onStart: () => void
  onMoved: (block: HTMLElement) => void
}

export function blockDragHandler({ canvas, frame: getFrame, block: activeBlock, scale, frameWidth, onStart, onMoved }: Options) {
  return (e: React.PointerEvent<HTMLButtonElement>) => {
    const root = canvas()
    const frame = getFrame()
    const d = frame?.contentDocument
    const block = activeBlock
    if (!root || !d || !frame || !block) return
    e.preventDefault()
    onStart()
    const handle = e.currentTarget
    handle.setPointerCapture(e.pointerId)
    let target: HTMLElement | null = null
    let after = false
    const unmark = () => root.querySelectorAll('[data-sdx-drop]').forEach((n) => n.removeAttribute('data-sdx-drop'))
    const move = (ev: PointerEvent) => {
      const box = frame.getBoundingClientRect()
      const x = (ev.clientX - box.left) / scale
      const y = (ev.clientY - box.top) / scale
      const height = box.height / scale
      // Kéo sát mép trên hoặc dưới thì trang tự cuộn.
      if (y < 80) d.defaultView!.scrollBy({ top: -40, behavior: 'instant' })
      if (y > height - 80) d.defaultView!.scrollBy({ top: 40, behavior: 'instant' })
      unmark()
      const found = d.elementFromPoint(Math.min(Math.max(x, 5), frameWidth - 25), Math.min(Math.max(y, 2), height - 2))
      target = found ? blockOf(root, found) : null
      if (!target || target === block) return
      const rect = target.getBoundingClientRect()
      after = y > rect.top + rect.height / 2
      target.setAttribute('data-sdx-drop', after ? 'after' : 'before')
    }
    const up = () => {
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', up)
      handle.removeEventListener('pointercancel', up)
      unmark()
      if (target && moveBlock(block, target, after)) onMoved(block)
    }
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', up)
    handle.addEventListener('pointercancel', up)
  }
}
