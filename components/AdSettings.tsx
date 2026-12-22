'use client'
import { useEffect, useState } from 'react'

export default function AdSettings() {
  const [ad, setAd] = useState({ type: 'image', url: '', link: '', seconds: 5 })
  const [msg, setMsg] = useState('')
  useEffect(() => { fetch('/api/ads', { cache: 'no-store' }).then((r) => r.json()).then((d) => d.ad && setAd(d.ad)).catch(() => {}) }, [])
  const save = async () => {
    const r = await fetch('/api/ads', { method: 'POST', body: JSON.stringify(ad) }).catch(() => null)
    setMsg(r?.ok ? 'Ad saved' : 'Save failed. Try again.')
  }
  const box = { width: '100%', height: 42, margin: '6px 0', padding: '0 12px', borderRadius: 10, background: '#1e293b', color: '#fff', border: 0 }
  return (
    <div>
      <select style={box} value={ad.type} onChange={(e) => setAd({ ...ad, type: e.target.value })}><option value="image">Image</option><option value="video">Video (mp4)</option></select>
      <input style={box} placeholder="Image / video URL (https://…)" value={ad.url} onChange={(e) => setAd({ ...ad, url: e.target.value })} />
      <input style={box} placeholder="Click link (optional)" value={ad.link} onChange={(e) => setAd({ ...ad, link: e.target.value })} />
      <input style={box} type="number" min={0} max={60} aria-label="Skip seconds" value={ad.seconds} onChange={(e) => setAd({ ...ad, seconds: Number(e.target.value) })} />
      <button style={{ ...box, background: '#facc15', color: '#000', fontWeight: 800 }} onClick={save}>Save ad</button>
      <p>{msg}</p>
    </div>
  )
}
