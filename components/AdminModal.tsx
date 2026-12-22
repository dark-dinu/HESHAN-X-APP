'use client'
import { memo, useCallback, useEffect, useMemo, useState } from 'react'

type U = { id: string; name: string; email: string; plan: 'normal' | 'premium'; isOwner?: boolean; premiumUntil?: string | null }
type Overview = {
  users: { total: number; premium: number; new7d: number; new24h: number }
  online: number
  downloads: Record<string, number>
  totalDownloads: number
  recentDownloads: { p: string; t: string; u?: string }[]
  music: { tracks: number; plays: number; searches: number }
  topTracks: { id: string; title: string; artist: string; thumbnail?: string; searchCount: number; playCount: number }[]
  recentUsers: { id: string; name: string; email: string; plan: string; provider?: string; createdAt: string }[]
}
type Tab = 'overview' | 'users' | 'music' | 'ads'
type Msg = { ok: boolean; text: string } | null

import { BarChart3, Users, Music, Megaphone } from 'lucide-react'
import AdSettings from './AdSettings'

const nf = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n))
const ago = (iso: string) => {
  const s = Math.max(1, (Date.now() - new Date(iso).getTime()) / 1000)
  return s < 3600 ? `${Math.floor(s / 60) || 1}m` : s < 86400 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 86400)}d`
}
const COLORS: Record<string, string> = { youtube: '#ff3b3b', tiktok: '#25f4ee', instagram: '#e1306c', facebook: '#1877f2', spotify: '#1ed760', pinterest: '#e60023', x: '#e2e8f0', whatsapp: '#25d366' }

const Stat = memo(({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) => (
  <div className="ad-stat" style={{ ['--c' as any]: color }}><small>{label}</small><b>{value}</b>{sub && <em>{sub}</em>}</div>
))
Stat.displayName = 'Stat'

export default function AdminModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('overview')
  const [ov, setOv] = useState<Overview | null>(null)
  const [users, setUsers] = useState<U[]>([])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'all' | 'premium' | 'normal'>('all')
  const [busy, setBusy] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<Msg>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [a, b] = await Promise.all([fetch('/api/admin/overview', { cache: 'no-store' }), fetch('/api/admin/users', { cache: 'no-store' })])
      const [da, db] = await Promise.all([a.json().catch(() => ({})), b.json().catch(() => ({}))])
      if (a.ok) setOv(da)
      else setMsg({ ok: false, text: da.error || 'Failed to load overview' })
      if (b.ok && Array.isArray(db.users)) setUsers(db.users)
    } catch { setMsg({ ok: false, text: 'Network error' }) }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!open) return
    setMsg(null); load()
    const id = setInterval(load, 30_000)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', esc)
    return () => { clearInterval(id); document.body.style.overflow = prev; document.removeEventListener('keydown', esc) }
  }, [open, load, onClose])

  const setPlan = async (email: string, plan: 'premium' | 'normal', days = 0) => {
    const e = email.trim().toLowerCase()
    if (!e) return setMsg({ ok: false, text: 'Email ලිපිනයක් ඇතුළත් කරන්න හෝ තෝරන්න.' })
    setBusy(e); setMsg(null)
    try {
      const r = await fetch('/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, plan, days }) })
      const d = await r.json()
      if (!r.ok) setMsg({ ok: false, text: d.error || 'Failed' })
      else {
        setMsg({ ok: true, text: `${e} → ${plan === 'premium' ? '⭐ PREMIUM' : 'Normal'}` })
        setUsers((p) => p.map((u) => (u.email === e ? { ...u, plan, premiumUntil: d.user.premiumUntil } : u)))
        setOv((o) => (o ? { ...o, users: { ...o.users, premium: o.users.premium + (plan === 'premium' ? 1 : -1) } } : o))
      }
    } catch { setMsg({ ok: false, text: 'Network error' }) }
    setBusy('')
  }

  const removeTrack = async (id: string) => {
    if (!confirm('මේ සින්දුව Most Searched ලිස්ට් එකෙන් ඉවත් කරනවාද?')) return
    setBusy(id)
    const r = await fetch('/api/admin/music', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }).catch(() => null)
    if (r?.ok) { setOv((o) => (o ? { ...o, topTracks: o.topTracks.filter((t) => t.id !== id) } : o)); setMsg({ ok: true, text: 'Track removed' }) }
    else setMsg({ ok: false, text: 'Remove failed' })
    setBusy('')
  }

  const exportCsv = () => {
    const rows = [['name', 'email', 'plan'], ...users.map((u) => [u.name, u.email, u.plan])]
    const blob = new Blob([rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'heshan-users.csv'; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return users.filter((u) => (filter === 'all' || u.plan === filter) && (!s || u.email.toLowerCase().includes(s) || u.name.toLowerCase().includes(s)))
  }, [users, q, filter])

  if (!open) return null
  const maxDl = Math.max(1, ...Object.values(ov?.downloads || {}))

  return (
    <div className="ad-ov" onClick={onClose}>
      <style>{CSS}</style>
      <div className="ad" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Owner admin panel">
        <header>
          <span>👑 <b>Owner Dashboard</b></span>
          <span className="ad-live"><i /> {ov?.online ?? 0} online</span>
          <button onClick={load} aria-label="Refresh" className={loading ? 'spin' : ''}>↻</button>
          <button onClick={onClose} aria-label="Close">✕</button>
        </header>
        <nav>{(['overview', 'users', 'music', 'ads'] as Tab[]).map((t) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t === 'overview' ? <BarChart3 size={15} /> : t === 'users' ? <Users size={15} /> : t === 'music' ? <Music size={15} /> : <Megaphone size={15} />} {t}</button>)}</nav>
        {msg && <div className={`ad-msg ${msg.ok ? 'ok' : 'er'}`}>{msg.text}</div>}

        <div className="ad-body">
          {tab === 'overview' && (ov ? (
            <>
              <div className="ad-grid">
                <Stat label="Total users" value={nf(ov.users.total)} sub={`+${ov.users.new24h} today`} color="#38bdf8" />
                <Stat label="Premium" value={nf(ov.users.premium)} sub={`${ov.users.total ? Math.round((ov.users.premium / ov.users.total) * 100) : 0}% of users`} color="#facc15" />
                <Stat label="Downloads" value={nf(ov.totalDownloads)} sub="all platforms" color="#4ade80" />
                <Stat label="New (7 days)" value={nf(ov.users.new7d)} sub="signups" color="#c084fc" />
                <Stat label="Song plays" value={nf(ov.music.plays)} sub={`${nf(ov.music.searches)} searches`} color="#fb923c" />
                <Stat label="Tracked songs" value={nf(ov.music.tracks)} sub="in Most Searched" color="#f472b6" />
              </div>
              <h4>Downloads by platform</h4>
              <div className="ad-bars">
                {Object.entries(ov.downloads).sort((a, b) => b[1] - a[1]).map(([p, n]) => (
                  <div key={p}><span>{p}</span><div><i style={{ width: `${(n / maxDl) * 100}%`, background: COLORS[p] || '#94a3b8' }} /></div><b>{nf(n)}</b></div>
                ))}
              </div>
              <h4>Recent signups</h4>
              {ov.recentUsers.map((u) => (
                <div className="ad-li" key={u.id}><span className="av">{u.name.slice(0, 1).toUpperCase()}</span><span><b>{u.name}</b><small>{u.email} • {u.provider}</small></span><em>{ago(u.createdAt)}</em></div>
              ))}
              <h4>Live download feed</h4>
              {ov.recentDownloads.length ? ov.recentDownloads.map((r, i) => (
                <div className="ad-li" key={i}><span className="av" style={{ background: COLORS[r.p] || '#334155', color: '#000' }}>↓</span><span><b>{r.p}</b><small>{r.u || 'guest'}</small></span><em>{ago(r.t)}</em></div>
              )) : <p className="ad-empty">No downloads yet.</p>}
            </>
          ) : <p className="ad-empty">{loading ? 'Loading…' : 'No data'}</p>)}

          {tab === 'users' && (
            <>
              <div className="ad-tools">
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email…" />
                <button onClick={exportCsv} title="Export CSV">⬇ CSV</button>
              </div>
              <div className="ad-seg">{(['all', 'premium', 'normal'] as const).map((f) => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div>
              {q.includes('@') && !shown.length && (
                <div className="ad-act"><button className="gold" disabled={!!busy} onClick={() => setPlan(q, 'premium', 30)}>⭐ 30 days Premium: {q}</button></div>
              )}
              <small className="ad-cnt">{shown.length} users</small>
              {shown.map((u) => (
                <div className="ad-li" key={u.id}>
                  <span className="av">{u.name.slice(0, 1).toUpperCase()}</span>
                  <span><b>{u.name} {u.isOwner && '👑'}</b><small>{u.email}</small></span>
                  {u.isOwner ? <em className="pill gold">OWNER</em> : (
                    <select className={`pill ${u.plan === 'premium' ? 'gold' : ''}`} value="" disabled={busy === u.email} onChange={(e) => { const v = e.target.value; setPlan(u.email, v === 'n' ? 'normal' : 'premium', Number(v) || 0) }}>
                      <option value="" disabled>{u.plan !== 'premium' ? 'Normal' : u.premiumUntil ? `⭐ ${new Date(u.premiumUntil).toLocaleDateString('en-GB')}` : '⭐ Lifetime'}</option>
                      <option value="7">7 days · LKR 50</option>
                      <option value="30">30 days · LKR 300</option>
                      <option value="life">Lifetime · LKR 700</option>
                      <option value="n">Normal</option>
                    </select>
                  )}
                </div>
              ))}
            </>
          )}

          {tab === 'ads' && <AdSettings />}

          {tab === 'music' && (
            <>
              <h4>Top searched songs</h4>
              {ov?.topTracks.length ? ov.topTracks.map((t, i) => (
                <div className="ad-li" key={t.id}>
                  <span className="rk">{i + 1}</span>
                  {t.thumbnail ? <img src={t.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="av">♪</span>}
                  <span><b>{t.title}</b><small>{t.artist} • {t.searchCount} searches • {t.playCount} plays</small></span>
                  <button className="pill red" disabled={busy === t.id} onClick={() => removeTrack(t.id)}>Remove</button>
                </div>
              )) : <p className="ad-empty">No tracked songs yet.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

const CSS = `
.ad-ov{position:fixed;inset:0;z-index:1000;background:rgba(3,6,14,.78);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:flex;align-items:flex-end;justify-content:center}
@media(min-width:640px){.ad-ov{align-items:center}}
.ad{width:100%;max-width:620px;height:92dvh;max-height:760px;display:flex;flex-direction:column;border-radius:24px 24px 0 0;background:#0e121d;border:1px solid rgba(255,255,255,.1);color:#fff;animation:adUp .28s cubic-bezier(.2,.8,.2,1);overflow:hidden}
@media(min-width:640px){.ad{border-radius:24px}}
@keyframes adUp{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
.ad header{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.08)}
.ad header>span:first-child{flex:1;font-size:16px}
.ad header button{width:34px;height:34px;border-radius:10px;border:0;background:rgba(255,255,255,.07);color:#fff;font-size:16px;cursor:pointer}
.ad header .spin{animation:adR .8s linear infinite}@keyframes adR{to{transform:rotate(360deg)}}
.ad-live{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#4ade80}.ad-live i{width:8px;height:8px;border-radius:50%;background:#4ade80;box-shadow:0 0 0 0 rgba(74,222,128,.6);animation:adP 1.8s infinite}
@keyframes adP{70%{box-shadow:0 0 0 7px rgba(74,222,128,0)}100%{box-shadow:0 0 0 0 rgba(74,222,128,0)}}
.ad nav{display:flex;gap:6px;padding:10px 16px 0}.ad nav button{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;text-transform:capitalize;padding:9px 4px;border:0;border-radius:10px;background:rgba(255,255,255,.05);color:#94a3b8;font-weight:700;font-size:12.5px;cursor:pointer}
.ad nav .on{background:#facc15;color:#0b0f19}
.ad-msg{margin:10px 16px 0;padding:9px 12px;border-radius:10px;font-size:12.5px}.ad-msg.ok{background:rgba(34,197,94,.14);color:#86efac}.ad-msg.er{background:rgba(239,68,68,.14);color:#fca5a5}
.ad-body{flex:1;overflow-y:auto;padding:12px 16px 24px;-webkit-overflow-scrolling:touch}
.ad h4{margin:20px 0 8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8}
.ad-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}@media(min-width:520px){.ad-grid{grid-template-columns:repeat(3,1fr)}}
.ad-stat{padding:12px;border-radius:14px;background:linear-gradient(145deg,color-mix(in srgb,var(--c) 16%,transparent),rgba(255,255,255,.03));border:1px solid color-mix(in srgb,var(--c) 30%,transparent)}
.ad-stat small{display:block;font-size:11px;color:#94a3b8}.ad-stat b{display:block;font-size:24px;font-weight:900;color:var(--c);margin:2px 0}.ad-stat em{font-style:normal;font-size:11px;color:#94a3b8}
.ad-bars>div{display:flex;align-items:center;gap:10px;margin-bottom:7px;font-size:12px}.ad-bars span{width:68px;text-transform:capitalize;color:#cbd5e1}
.ad-bars div div{flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.07);overflow:hidden}.ad-bars i{display:block;height:100%;border-radius:4px;transition:width .6s}.ad-bars b{width:44px;text-align:right}
.ad-li{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.05)}
.ad-li>span:nth-child(2),.ad-li>span:nth-child(3){flex:1;min-width:0}.ad-li b{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ad-li small{display:block;font-size:11.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ad-li em{font-style:normal;font-size:11px;color:#64748b}
.ad-li .av{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#1e293b;font-weight:800;font-size:14px}.ad-li img{width:40px;height:40px;border-radius:8px;object-fit:cover;flex:none}
.ad-li .rk{width:20px;text-align:center;font-weight:800;color:#facc15;flex:none}
.pill{flex:none;padding:6px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);color:#e2e8f0;font-size:11.5px;font-weight:800;cursor:pointer}
.pill.gold{background:rgba(250,204,21,.16);border-color:rgba(250,204,21,.5);color:#fde047}.pill.red{background:rgba(239,68,68,.14);border-color:rgba(239,68,68,.4);color:#fca5a5}.pill:disabled{opacity:.5}
.ad-tools{display:flex;gap:8px}.ad-tools input{flex:1;min-width:0;height:42px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#fff;font-size:14px;outline:0}
.ad-tools button{padding:0 14px;border-radius:12px;border:0;background:rgba(255,255,255,.08);color:#fff;font-weight:700;font-size:12px;cursor:pointer}
.ad-seg{display:flex;gap:6px;margin:10px 0}.ad-seg button{padding:6px 14px;border-radius:999px;border:0;background:rgba(255,255,255,.05);color:#94a3b8;font-size:12px;font-weight:700;text-transform:capitalize;cursor:pointer}.ad-seg .on{background:#fff;color:#000}
.ad-act .gold{width:100%;height:44px;border:0;border-radius:12px;background:linear-gradient(135deg,#facc15,#f59e0b);color:#0b0f19;font-weight:800;cursor:pointer;margin-bottom:8px}
.ad-cnt{color:#64748b}.ad-empty{color:#64748b;font-size:13px;text-align:center;padding:20px 0}
@media (prefers-reduced-motion:reduce){.ad,.ad-live i,.ad header .spin{animation:none!important}}
`
