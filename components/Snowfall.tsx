'use client'
import { useEffect, useState } from 'react'
import { useI18n } from './I18nProvider'

type FlakeItem = {
  id: number
  left: number
  size: number
  duration: number
  delay: number
  opacity: number
  drift: number
}

export default function Snowfall() {
  const { snowOn, dataSaver } = useI18n()
  const [flakes, setFlakes] = useState<FlakeItem[]>([])

  useEffect(() => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 520
    const count = isMobile ? 28 : 45

    const generated: FlakeItem[] = Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: 3 + Math.random() * 5,
      duration: 7 + Math.random() * 9,
      delay: -(Math.random() * 12),
      opacity: 0.35 + Math.random() * 0.55,
      drift: (Math.random() - 0.5) * 60,
    }))

    setFlakes(generated)
  }, [])

  if (!snowOn || dataSaver || flakes.length === 0) return null

  return (
    <>
      <style>{`
        @keyframes heshanSnowFall {
          0% {
            transform: translate3d(0, -15px, 0) scale(0.9);
          }
          50% {
            transform: translate3d(var(--drift, 20px), 50vh, 0) scale(1.05);
          }
          100% {
            transform: translate3d(calc(var(--drift, 20px) * -0.6), 105vh, 0) scale(0.95);
          }
        }
        .heshan-snowflake {
          position: fixed;
          top: -12px;
          border-radius: 50%;
          background: radial-gradient(circle, #ffffff 0%, rgba(226, 241, 255, 0.85) 55%, rgba(255, 255, 255, 0) 100%);
          box-shadow: 0 0 8px rgba(255, 255, 255, 0.65);
          pointer-events: none;
          will-change: transform;
          animation-name: heshanSnowFall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
      `}</style>

      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9990,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        {flakes.map((f) => (
          <span
            key={f.id}
            className="heshan-snowflake"
            style={
              {
                left: `${f.left}%`,
                width: `${f.size}px`,
                height: `${f.size}px`,
                opacity: f.opacity,
                animationDuration: `${f.duration}s`,
                animationDelay: `${f.delay}s`,
                ['--drift' as any]: `${f.drift}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </>
  )
}
