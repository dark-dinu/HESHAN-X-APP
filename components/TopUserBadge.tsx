'use client'
import { useEffect, useState } from 'react'

type Leader = { name: string; avatar?: string; downloads: number }

const CSS = `
.tu-card{
  position:relative;
  display:flex;
  flex-direction:column;
  gap:6px;
  width:100%;
  max-width:680px;
  margin:14px auto 12px;
  padding:14px 16px;
  border-radius:16px;
  background:rgba(15,23,42,0.72);
  border:1px solid rgba(255,255,255,0.08);
  backdrop-filter:blur(10px);
  -webkit-backdrop-filter:blur(10px);
  text-align:left;
  box-sizing:border-box;
}
.tu-top{
  display:flex;
  align-items:center;
  gap:6px;
  font-size:12px;
  font-weight:600;
  color:#94a3b8;
}
.tu-dot{
  display:inline-flex;
  width:16px;
  height:16px;
  flex-shrink:0;
}
.tu-name{
  font-size:20px;
  font-weight:800;
  color:#ffffff;
  line-height:1.2;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}
.tu-sub{
  font-size:12px;
  font-weight:600;
  color:#4ade80;
}
`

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

  return (
    <>
      <style>{CSS}</style>
      <div className="tu-card">
        <div className="tu-top">
          <svg viewBox="0 0 64 64" className="tu-dot" aria-hidden="true">
            <path d="M18 4 L30 4 L34 26 L24 26 Z" fill="#dc2626" />
            <path d="M46 4 L34 4 L30 26 L40 26 Z" fill="#b91c1c" />
            <circle cx="32" cy="40" r="20" fill="#eab308" stroke="#fef08a" strokeWidth="2" />
            <text
              x="32"
              y="47"
              textAnchor="middle"
              fontSize="20"
              fontWeight="900"
              fill="#451a03"
              fontFamily="system-ui, sans-serif"
            >
              1
            </text>
          </svg>
          <span>Top User</span>
        </div>

        <div className="tu-name">{top ? top.name : 'Be the #1 User'}</div>
        <div className="tu-sub">Most active member</div>
      </div>
    </>
  )
}
