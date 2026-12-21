import { useEffect, useRef } from 'react'

export function Starfield({ density = 85, className = '' }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width = 0
    let height = 0
    let stars = []
    let frameId = 0

    const init = () => {
      width = canvas.width = canvas.offsetWidth || 800
      height = canvas.height = canvas.offsetHeight || 400
      stars = Array.from({ length: density }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.35 + 0.3,
        speed: Math.random() * 0.14 + 0.03,
        phase: Math.random() * Math.PI * 2,
      }))
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      const t = Date.now() / 1600
      ctx.fillStyle = '#CFFAFE'
      for (const s of stars) {
        ctx.globalAlpha = 0.28 + 0.55 * Math.abs(Math.sin(t + s.phase))
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
        if (!reduced) {
          s.y -= s.speed
          if (s.y < 0) s.y = height
        }
      }
      if (!reduced) frameId = requestAnimationFrame(draw)
    }

    init()
    draw()

    const onResize = () => {
      init()
      if (reduced) draw()
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener('resize', onResize)
    }
  }, [density])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  )
}
