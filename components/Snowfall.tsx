'use client'
import { useEffect, useRef } from 'react'
import { useI18n } from './I18nProvider'

export default function Snowfall() {
  const { snowOn, dataSaver } = useI18n()
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!snowOn || dataSaver) return
    const container = containerRef.current
    if (!container || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    container.innerHTML = ''
    const isMobile = window.innerWidth < 520
    const count = isMobile ? 16 : 30

    type Flake = {
      el: HTMLSpanElement
      x: number
      y: number
      speedY: number
      swayAmp: number
      swaySpeed: number
      phase: number
    }

    const flakes: Flake[] = []
    const w = window.innerWidth
    const h = window.innerHeight

    for (let i = 0; i < count; i++) {
      const el = document.createElement('span')
      const size = 3 + Math.random() * 5.5
      const opacity = 0.45 + Math.random() * 0.5

      el.style.position = 'absolute'
      el.style.top = '0px'
      el.style.left = '0px'
      el.style.width = `${size}px`
      el.style.height = `${size}px`
      el.style.borderRadius = '50%'
      el.style.background = 'radial-gradient(circle, #ffffff 10%, rgba(224,242,254,0.85) 60%, rgba(255,255,255,0) 100%)'
      el.style.opacity = String(opacity)
      el.style.pointerEvents = 'none'
      el.style.willChange = 'transform'

      container.appendChild(el)

      flakes.push({
        el,
        x: Math.random() * w,
        y: Math.random() * h,
        speedY: 0.7 + Math.random() * 1.4,
        swayAmp: 12 + Math.random() * 25,
        swaySpeed: 0.01 + Math.random() * 0.015,
        phase: Math.random() * Math.PI * 2,
      })
    }

    let rafId = 0
    const tick = () => {
      const curW = window.innerWidth
      const curH = window.innerHeight

      for (const f of flakes) {
        f.y += f.speedY
        f.phase += f.swaySpeed
        const drawX = f.x + Math.sin(f.phase) * f.swayAmp

        if (f.y > curH + 10) {
          f.y = -10
          f.x = Math.random() * curW
        }

        f.el.style.transform = `translate3d(${drawX.toFixed(1)}px, ${f.y.toFixed(1)}px, 0)`
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      if (container) container.innerHTML = ''
    }
  }, [snowOn, dataSaver])

  if (!snowOn || dataSaver) return null

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 9999,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    />
  )
}
