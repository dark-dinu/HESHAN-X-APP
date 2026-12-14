'use client'
import { useEffect, useRef } from 'react'
import { useI18n } from './I18nProvider'

type Flake = {
  x: number
  y: number
  radius: number
  speedY: number
  drift: number
  swingSpeed: number
  swingStep: number
  opacity: number
}

export default function Snowfall() {
  const { snowOn, dataSaver, animationsOn } = useI18n()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!snowOn || dataSaver || !animationsOn) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId = 0
    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const onResize = () => {
      if (!canvas) return
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', onResize)

    // Screen size එකට ගැළපෙන විදිහට ස්වභාවික හිම පියලි ප්‍රමාණය
    const count = width < 520 ? 38 : 65
    const flakes: Flake[] = Array.from({ length: count }, () => {
      const depth = Math.random() // 0 = ඈතින් පේන පොඩි හිම, 1 = ළඟින් වැටෙන ලොකු හිම
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 1.1 + depth * 2.5,
        speedY: 0.45 + depth * 1.15,
        drift: (Math.random() - 0.5) * 0.35,
        swingSpeed: 0.008 + Math.random() * 0.014,
        swingStep: Math.random() * Math.PI * 2,
        opacity: 0.22 + depth * 0.55,
      }
    })

    const render = () => {
      ctx.clearRect(0, 0, width, height)

      for (const f of flakes) {
        f.swingStep += f.swingSpeed
        f.y += f.speedY
        f.x += Math.sin(f.swingStep) * 0.45 + f.drift

        if (f.y > height + 8) {
          f.y = -8
          f.x = Math.random() * width
        }
        if (f.x > width + 8) f.x = -8
        if (f.x < -8) f.x = width + 8

        // ඇත්තම හිම පියල්ලක් වගේ මැද සුදු පාට සහ වටේට මෘදු Glow එකක්
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 1.6)
        grad.addColorStop(0, `rgba(255, 255, 255, ${f.opacity})`)
        grad.addColorStop(0.6, `rgba(226, 241, 255, ${f.opacity * 0.55})`)
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)')

        ctx.beginPath()
        ctx.fillStyle = grad
        ctx.arc(f.x, f.y, f.radius * 1.6, 0, Math.PI * 2)
        ctx.fill()
      }

      animId = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', onResize)
    }
  }, [snowOn, dataSaver, animationsOn])

  if (!snowOn || dataSaver || !animationsOn) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 45,
        pointerEvents: 'none', // කිසිම බටන් එකකට බාධාවක් නොවී ටච් වෙන්න
      }}
    />
  )
}
