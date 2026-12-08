// Banner slider ở trang chủ: nút mũi tên, chấm chỉ vị trí, tự chuyển ảnh. Vuốt tay dùng cuộn gốc của trình duyệt.
document.querySelectorAll('[data-hb-slider]').forEach((slider) => {
  const track = slider.querySelector('.hb-track')
  const dots = [...slider.querySelectorAll('[data-hb-dot]')]
  const total = track.children.length
  if (total < 2) return
  const current = () => Math.round(track.scrollLeft / track.clientWidth)
  const go = (index) => track.scrollTo({ left: ((index + total) % total) * track.clientWidth, behavior: 'smooth' })

  slider.querySelectorAll('[data-hb-step]').forEach((b) => b.addEventListener('click', () => go(current() + Number(b.dataset.hbStep))))
  dots.forEach((d) => d.addEventListener('click', () => go(Number(d.dataset.hbDot))))
  let frame = 0
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const now = current()
      dots.forEach((d, i) => (i === now ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')))
    })
  }, { passive: true })

  const seconds = Number(slider.dataset.seconds)
  if (!seconds || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  // Dừng khi người xem đang rê chuột, chạm hoặc chọn bằng bàn phím.
  let paused = false
  const pause = (value) => () => (paused = value)
  slider.addEventListener('mouseenter', pause(true))
  slider.addEventListener('mouseleave', pause(false))
  slider.addEventListener('focusin', pause(true))
  slider.addEventListener('focusout', pause(false))
  slider.addEventListener('touchstart', pause(true), { passive: true })
  slider.addEventListener('touchend', () => setTimeout(pause(false), 4000), { passive: true })
  setInterval(() => !paused && !document.hidden && go(current() + 1), seconds * 1000)
})
