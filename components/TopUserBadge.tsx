'use client'
import { useEffect, useState } from 'react'

type Leader = { name: string; avatar?: string; downloads: number }

export default function TopUserBadge() {
  const [top, setTop] = useState<Leader | null>(null)

  const load = async () => {
    try {
      const r = await fetch('/api/top-user', { cache: 'no-store' })
      const d = await r.json()
      if (d?.topUser) setTop(d.topUser)
    } catch {}
  }

  useEffect(() => {
    load()
    const onDl = () => setTimeout(load, 800)
    window.addEventListener('heshan-download', onDl)
    const id = setInterval(load, 30000)
    return () => {
      window.removeEventListener('heshan-download', onDl)
      clearInterval(id)
    }
  }, [])

  if (!top) return null

  return (
    <div className="inline-flex items-center gap-3 px-4 py-2 rounded-2xl bg-black/50 border border-red-500/30 backdrop-blur-md shadow-[0_0_24px_rgba(239,68,68,0.18)]">
      {/* Realistic 3D Gold Medal SVG */}
      <div className="relative w-10 h-10 shrink-0 drop-shadow-[0_2px_8px_rgba(251,191,36,0.55)]">
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="ribbonL" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </linearGradient>
            <linearGradient id="goldRim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="45%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#a16207" />
            </linearGradient>
            <radialGradient id="goldFace" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </radialGradient>
          </defs>
          {/* Ribbons */}
          <path d="M18 4 L30 4 L34 26 L24 26 Z" fill="url(#ribbonL)" />
          <path d="M46 4 L34 4 L30 26 L40 26 Z" fill="#b91c1c" />
          {/* Outer Metallic Rim */}
          <circle cx="32" cy="40" r="20" fill="url(#goldRim)" stroke="#fef08a" strokeWidth="1" />
          {/* Inner Engraved Face */}
          <circle cx="32" cy="40" r="15.5" fill="url(#goldFace)" />
          {/* Star / 1 */}
          <text
            x="32"
            y="46"
            textAnchor="middle"
            fontSize="18"
            fontWeight="900"
            fill="#451a03"
            fontFamily="system-ui, sans-serif"
          >
            1
          </text>
        </svg>
      </div>

      <div className="text-left leading-tight">
        <div className="text-[10px] font-bold tracking-widest uppercase text-amber-400">
          Top Downloader
        </div>
        <div className="text-sm font-bold text-white truncate max-w-[160px]">
          {top.name}
        </div>
        <div className="text-[11px] text-zinc-400">
          {top.downloads} downloads
        </div>
      </div>
    </div>
  )
}
