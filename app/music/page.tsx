'use client'
import { memo, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as RME, type ReactNode } from 'react'

/* ------------------------------------------------------------------ */
/*  Types & helpers                                                    */
/* ------------------------------------------------------------------ */
type Track = { id: string; title: string; artist: string; views?: string; duration?: string; thumbnail?: string; url: string; searchCount?: number }
type Stream = Track & { src: string; saveToken?: string }
type Repeat = 'off' | 'all' | 'one'

const SHELVES = [
  { id: 'sinhala', title: 'Sinhala Top Hits', q: 'Sinhala Trending Songs 2026' },
  { id: 'dilu', title: 'DILU Beats', q: 'DILU Beats' },
  { id: 'global', title: 'Global Viral', q: 'Ed Sheeran The Weeknd Top Hits' },
]
const LS = { liked: 'heshan_liked_tracks', recent: 'heshan_recent_tracks' }

const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || '') as T } catch { return d } }
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
const clock = (s: number) => (Number.isFinite(s) && s >= 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00')
const post = (body: unknown) => fetch('/api/music/trending', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {})

// Resolved-stream cache (20 min) so replays and "next track" start instantly
const cache = new Map<string, { at: number; s: Stream }>()
const inflight = new Map<string, Promise<Stream>>()
async function resolve(t: Track): Promise<Stream> {
  const hit = cache.get(t.id)
  if (hit && Date.now() - hit.at < 20 * 60_000) return hit.s
  const run = inflight.get(t.id) || (async () => {
    const p = new URLSearchParams({ url: t.url, title: t.title, artist: t.artist, quality: '320kbps' })
    const r = await fetch(`/api/music/download?${p}`)
    const d = await r.json()
    if (!r.ok || !d.downloadUrl) throw new Error(d.error || 'Could not load audio stream.')
    const s: Stream = { ...t, title: d.title && d.title !== 'Spotify Track' ? d.title : t.title, artist: d.artist || t.artist, thumbnail: t.thumbnail || d.thumbnail || '', src: d.downloadUrl, saveToken: d.saveToken }
    cache.set(t.id, { at: Date.now(), s })
    return s
  })().finally(() => inflight.delete(t.id))
  inflight.set(t.id, run)
  return run
}

const I = ({ d, size = 20, fill }: { d: ReactNode; size?: number; fill?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>
)
const Play = (p: { size?: number }) => <I {...p} fill d={<path d="M7 4.5v15l13-7.5-13-7.5Z" />} />
const Pause = (p: { size?: number }) => <I {...p} fill d={<><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></>} />
const Next = (p: { size?: number }) => <I {...p} fill d={<><path d="m5 4 10 8-10 8V4Z" /><path d="M19 5v14" stroke="currentColor" fill="none" /></>} />
const Prev = (p: { size?: number }) => <I {...p} fill d={<><path d="M19 4 9 12l10 8V4Z" /><path d="M5 5v14" stroke="currentColor" fill="none" /></>} />
const Heart = ({ on, size }: { on?: boolean; size?: number }) => <I size={size} fill={on} d={<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11Z" />} />
const Dl = (p: { size?: number }) => <I {...p} d={<path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 20h16" />} />
const Search = (p: { size?: number }) => <I {...p} d={<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>} />
const Shuffle = (p: { size?: number }) => <I {...p} d={<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />} />
const Repeat1 = ({ one, size }: { one?: boolean; size?: number }) => <I size={size} d={<><path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />{one && <path d="M11 10h1v4" />}</>} />
const Down = (p: { size?: number }) => <I {...p} d={<path d="m6 9 6 6 6-6" />} />
const Flame = (p: { size?: number }) => <I {...p} d={<path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-7-1 2-2 3-3 3 0-4-2-7-5-9 0 4-3 6-3 11 0 5 3 9 7 9Z" />} />

/* ------------------------------------------------------------------ */
/*  Small components                                                   */
/* ------------------------------------------------------------------ */
function Cover({ src, size, cls = '' }: { src?: string; size?: number; cls?: string }) {
  return src ? <img className={`cv ${cls}`} src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" width={size} height={size} /> : <span className={`cv ph ${cls}`} />
}

// Owns its own state, so audio time updates never re-render the page
function Progress({ audio, full }: { audio: React.RefObject<HTMLAudioElement | null>; full?: boolean }) {
  const [t, setT] = useState(0)
  const [d, setD] = useState(0)
  useEffect(() => {
    const a = audio.current
    if (!a) return
    const up = () => { setT(a.currentTime); setD(a.duration || 0) }
    a.addEventListener('timeupdate', up); a.addEventListener('loadedmetadata', up)
    up()
    return () => { a.removeEventListener('timeupdate', up); a.removeEventListener('loadedmetadata', up) }
  }, [audio])
  const pct = d > 0 ? (t / d) * 100 : 0
  if (!full) return <div className="mini-bar"><i style={{ width: `${pct}%` }} /></div>
  return (
    <div className="seek">
      <input type="range" min={0} max={d || 0} step={0.5} value={t} aria-label="Seek" style={{ ['--p' as any]: `${pct}%` }}
        onChange={(e) => { if (audio.current) audio.current.currentTime = Number(e.target.value) }} />
      <div><span>{clock(t)}</span><span>{clock(d)}</span></div>
    </div>
  )
}

type RowProps = { t: Track; n?: number; cur: boolean; playing: boolean; loading: boolean; liked: boolean; busyDl: boolean; onPlay: () => void; onLike: (e: RME, t: Track) => void; onDl: (e: RME, t: Track) => void; badge?: string }
const Row = memo(function Row({ t, n, cur, playing, loading, liked, busyDl, onPlay, onLike, onDl, badge }: RowProps) {
  return (
    <div className={`row${cur ? ' cur' : ''}`} onClick={onPlay} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && onPlay()}>
      {n != null && <span className={`rk${n <= 3 ? ' top' : ''}`}>{n}</span>}
      <span className="cvw"><Cover src={t.thumbnail} size={48} />{loading ? <b className="sp" /> : cur && playing ? <b className="eq"><u /><u /><u /></b> : null}</span>
      <span className="meta"><b>{t.title}</b><small>{t.artist}{badge ? ` • ${badge}` : ''}</small></span>
      <span className="dur">{t.duration || ''}</span>
      <button className={`ib${liked ? ' on' : ''}`} onClick={(e) => onLike(e, t)} aria-label="Like"><Heart on={liked} size={18} /></button>
      <button className="ib" onClick={(e) => onDl(e, t)} aria-label="Download MP3" disabled={busyDl}>{busyDl ? <b className="sp" /> : <Dl size={18} />}</button>
    </div>
  )
})

const Card = memo(function Card({ t, cur, playing, onPlay }: { t: Track; cur: boolean; playing: boolean; onPlay: () => void }) {
  return (
    <button className={`card${cur ? ' cur' : ''}`} onClick={onPlay}>
      <span className="cardc"><Cover src={t.thumbnail} size={160} /><i className="pb">{cur && playing ? <Pause size={18} /> : <Play size={18} />}</i></span>
      <b>{t.title}</b><small>{t.artist}</small>
    </button>
  )
})

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function MusicHub() {
  const audio = useRef<HTMLAudioElement | null>(null)
  const wrap = useRef<HTMLDivElement | null>(null)
  const skipSuggest = useRef(false)

  const [query, setQuery] = useState('')
  const [sugg, setSugg] = useState<string[]>([])
  const [results, setResults] = useState<Track[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [shelves, setShelves] = useState<Record<string, Track[]>>({})
  const [trending, setTrending] = useState<Track[] | null>(null)
  const [liked, setLiked] = useState<Track[]>([])
  const [recent, setRecent] = useState<Track[]>([])
  const [tab, setTab] = useState<'home' | 'liked'>('home')

  const [cur, setCur] = useState<Stream | null>(null)
  const [queue, setQueue] = useState<Track[]>([])
  const [playing, setPlaying] = useState(false)
  const [loadingId, setLoadingId] = useState('')
  const [dlId, setDlId] = useState('')
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState<Repeat>('all')
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')

  const likedIds = useMemo(() => new Set(liked.map((t) => t.id)), [liked])

  /* ---- initial data ---- */
  useEffect(() => {
    setLiked(read(LS.liked, [])); setRecent(read(LS.recent, []))
    fetch('/api/music/trending', { cache: 'no-store' }).then((r) => r.json()).then((d) => setTrending(Array.isArray(d?.tracks) ? d.tracks : [])).catch(() => setTrending([]))
    SHELVES.forEach((s, i) =>
      setTimeout(() => {
        fetch(`/api/music/search?q=${encodeURIComponent(s.q)}`).then((r) => r.json())
          .then((d) => setShelves((p) => ({ ...p, [s.id]: d?.tracks || [] }))).catch(() => setShelves((p) => ({ ...p, [s.id]: [] })))
      }, i * 350))
  }, [])

  // Fallback so "Most Searched" is never empty on a fresh database
  useEffect(() => {
    if (trending && trending.length < 3 && shelves.sinhala?.length) setTrending((p) => [...(p || []), ...shelves.sinhala.filter((s) => !(p || []).some((x) => x.id === s.id))])
  }, [trending, shelves.sinhala])

  /* ---- suggestions ---- */
  useEffect(() => {
    if (skipSuggest.current) { skipSuggest.current = false; return }
    const q = query.trim()
    if (q.length < 2 || /^https?:|youtu|spotify\.com/i.test(q)) { setSugg([]); return }
    const ac = new AbortController()
    const id = setTimeout(() => {
      fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal: ac.signal }).then((r) => r.json()).then((d) => setSugg(d?.suggestions || [])).catch(() => {})
    }, 220)
    return () => { clearTimeout(id); ac.abort() }
  }, [query])
  useEffect(() => {
    const h = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setSugg([]) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  /* ---- playback ---- */
  const startStream = useCallback((s: Stream) => {
    setCur(s)
    const a = audio.current
    if (!a) return
    a.src = s.src
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    setRecent((p) => { const n = [s, ...p.filter((x) => x.id !== s.id)].slice(0, 12); write(LS.recent, n); return n })
    post({ action: 'record_play', track: s })
  }, [])

  const play = useCallback(async (t: Track, list?: Track[]) => {
    if (cur?.id === t.id && audio.current) { audio.current.paused ? audio.current.play() : audio.current.pause(); return }
    setError(''); setLoadingId(t.id)
    if (list) setQueue(list)
    try { startStream(await resolve(t)) } catch (e: any) { setError(e?.message || 'Network error while loading audio.') } finally { setLoadingId('') }
  }, [cur?.id, startStream])

  const step = useCallback((dir: 1 | -1, auto = false) => {
    if (!queue.length) return
    const i = queue.findIndex((t) => t.id === cur?.id)
    if (auto && repeat === 'one' && audio.current) { audio.current.currentTime = 0; audio.current.play(); return }
    let n = shuffle && queue.length > 1 ? (i + 1 + Math.floor(Math.random() * (queue.length - 1))) % queue.length : i + dir
    if (n >= queue.length || n < 0) { if (auto && repeat === 'off') { setPlaying(false); return } n = (n + queue.length) % queue.length }
    play(queue[n])
  }, [queue, cur?.id, repeat, shuffle, play])
  const stepRef = useRef(step); stepRef.current = step

  // Warm the cache for the next song so skipping feels instant
  useEffect(() => {
    if (!cur || !queue.length) return
    const i = queue.findIndex((t) => t.id === cur.id)
    const nxt = queue[(i + 1) % queue.length]
    if (nxt && nxt.id !== cur.id) { const id = setTimeout(() => resolve(nxt).catch(() => {}), 4000); return () => clearTimeout(id) }
  }, [cur, queue])

  useEffect(() => {
    if (!cur || !('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    ms.metadata = new MediaMetadata({ title: cur.title, artist: cur.artist, album: 'HESHAN OFC Music Hub', artwork: cur.thumbnail ? [{ src: cur.thumbnail, sizes: '480x360', type: 'image/jpeg' }] : [] })
    ms.setActionHandler('play', () => audio.current?.play())
    ms.setActionHandler('pause', () => audio.current?.pause())
    ms.setActionHandler('previoustrack', () => stepRef.current(-1))
    ms.setActionHandler('nexttrack', () => stepRef.current(1))
  }, [cur])

  /* ---- actions ---- */
  const search = async (q0?: string) => {
    const q = (q0 ?? query).trim()
    setSugg([])
    if (!q) return
    skipSuggest.current = true; setQuery(q); setError('')
    if (/open\.spotify\.com\/track\/|youtube\.com\/(watch|shorts)|youtu\.be\//i.test(q)) {
      return play({ id: 'direct_' + Date.now(), title: /spotify/i.test(q) ? 'Spotify Track' : 'YouTube Audio', artist: '320kbps Master Audio', url: q })
    }
    setSearching(true); setTab('home')
    try {
      const r = await fetch(`/api/music/search?q=${encodeURIComponent(q)}`)
      const d = await r.json()
      if (!r.ok) { setResults([]); setError(d.error || 'No matching tracks found.') }
      else { setResults(d.tracks || []); post({ action: 'record_search', tracks: d.tracks }) }
    } catch { setError('Unable to search right now. Please try again.') } finally { setSearching(false) }
  }

  const like = useCallback((e: RME, t: Track) => {
    e.stopPropagation()
    setLiked((p) => { const n = p.some((x) => x.id === t.id) ? p.filter((x) => x.id !== t.id) : [t, ...p]; write(LS.liked, n); return n })
  }, [])

  const download = useCallback(async (e: RME | null, t: Track) => {
    e?.stopPropagation()
    setDlId(t.id); setError('')
    try {
      const s = await resolve(t)
      const a = document.createElement('a')
      a.href = s.saveToken ? `/api/stream?t=${encodeURIComponent(s.saveToken)}` : s.src
      a.download = `${s.title}.mp3`; a.rel = 'noopener'
      document.body.appendChild(a); a.click(); a.remove()
    } catch (er: any) { setError(er?.message || 'Download failed.') } finally { setDlId('') }
  }, [])

  const rowOf = (t: Track, list: Track[], n?: number, badge?: string) => (
    <Row key={t.id} t={t} n={n} badge={badge} cur={cur?.id === t.id} playing={playing} loading={loadingId === t.id} liked={likedIds.has(t.id)} busyDl={dlId === t.id}
      onPlay={() => play(t, list)} onLike={like} onDl={download} />
  )
  const shelf = (title: string, list?: Track[]) => (
    <section className="sec" key={title}>
      <h2>{title}</h2>
      <div className="hs">
        {list ? list.map((t) => <Card key={t.id} t={t} cur={cur?.id === t.id} playing={playing} onPlay={() => play(t, list)} />) : Array.from({ length: 6 }, (_, i) => <span key={i} className="card sk" />)}
      </div>
    </section>
  )

  const mostSearched = trending?.slice(0, 15)

  return (
    <div className="mh">
      <style>{CSS}</style>
      <audio ref={audio} playsInline preload="auto"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => stepRef.current(1, true)}
        onError={() => cur && setError('Playback failed. Try another version of this song.')} />

      <header className="top">
        <h1>Music Hub</h1>
        <p>Stream & download 320kbps MP3 — free</p>
        <div className="sbox" ref={wrap}>
          <form onSubmit={(e) => { e.preventDefault(); search() }}>
            <Search size={18} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Songs, artists or paste a YouTube / Spotify link" enterKeyHint="search" autoComplete="off" spellCheck={false} />
            {query && <button type="button" className="x" onClick={() => { setQuery(''); setResults(null); setSugg([]) }} aria-label="Clear">✕</button>}
          </form>
          {sugg.length > 0 && <ul className="sg">{sugg.map((s) => <li key={s}><button type="button" onClick={() => search(s)}><Search size={14} />{s}</button></li>)}</ul>}
        </div>
        <nav className="chips">
          <button className={tab === 'home' && !results ? 'on' : ''} onClick={() => { setTab('home'); setResults(null); setQuery('') }}>Home</button>
          <button className={tab === 'liked' ? 'on' : ''} onClick={() => { setTab('liked'); setResults(null) }}>♥ Liked {liked.length > 0 && <em>{liked.length}</em>}</button>
        </nav>
      </header>

      {error && <div className="err" role="alert">{error}</div>}

      {tab === 'liked' ? (
        <section className="sec"><h2>Liked Songs</h2>
          {liked.length ? <div className="list">{liked.map((t) => rowOf(t, liked))}</div> : <p className="empty">Tap ♥ on any song to save it here.</p>}
        </section>
      ) : (
        <>
          {(searching || results) && (
            <section className="sec"><h2>{searching ? 'Searching…' : `Results for “${query}”`}</h2>
              <div className="list">{searching ? Array.from({ length: 6 }, (_, i) => <span key={i} className="row sk" />) : results!.map((t) => rowOf(t, results!))}</div>
            </section>
          )}
          {!results && !searching && (
            <>
              {recent.length > 0 && shelf('Recently Played', recent)}
              {SHELVES.map((s) => shelf(s.title, shelves[s.id]?.length ? shelves[s.id] : shelves[s.id] ? [] : undefined))}
            </>
          )}
        </>
      )}

      {/* Most searched songs – always at the bottom */}
      <section className="sec ms">
        <h2><Flame size={20} /> Most Searched on HESHAN OFC</h2>
        {mostSearched === undefined || trending === null
          ? <div className="list">{Array.from({ length: 5 }, (_, i) => <span key={i} className="row sk" />)}</div>
          : <div className="list">{mostSearched.map((t, i) => rowOf(t, mostSearched, i + 1, t.searchCount ? `${t.searchCount} searches` : t.views))}</div>}
      </section>

      {/* Mini player */}
      {cur && (
        <div className="mini" onClick={() => setOpen(true)}>
          <Cover src={cur.thumbnail} size={44} />
          <span className="meta"><b>{cur.title}</b><small>{cur.artist}</small></span>
          <button className={`ib${likedIds.has(cur.id) ? ' on' : ''}`} onClick={(e) => like(e, cur)} aria-label="Like"><Heart on={likedIds.has(cur.id)} /></button>
          <button className="pp" onClick={(e) => { e.stopPropagation(); audio.current?.paused ? audio.current.play() : audio.current?.pause() }} aria-label="Play/Pause">{playing ? <Pause /> : <Play />}</button>
          <Progress audio={audio} />
        </div>
      )}

      {/* Full-screen player */}
      {cur && open && (
        <div className="np" role="dialog" aria-label="Now playing">
          <div className="npbg" style={{ backgroundImage: cur.thumbnail ? `url(${cur.thumbnail})` : undefined }} />
          <div className="npin">
            <button className="ib" onClick={() => setOpen(false)} aria-label="Close"><Down size={26} /></button>
            <Cover src={cur.thumbnail} size={320} cls="big" />
            <div className="npt"><span><b>{cur.title}</b><small>{cur.artist}</small></span>
              <button className={`ib${likedIds.has(cur.id) ? ' on' : ''}`} onClick={(e) => like(e, cur)}><Heart on={likedIds.has(cur.id)} size={24} /></button></div>
            <Progress audio={audio} full />
            <div className="ctl">
              <button className={`ib${shuffle ? ' g' : ''}`} onClick={() => setShuffle((s) => !s)} aria-label="Shuffle"><Shuffle /></button>
              <button className="ib" onClick={() => step(-1)} aria-label="Previous"><Prev size={26} /></button>
              <button className="pp big" onClick={() => (audio.current?.paused ? audio.current.play() : audio.current?.pause())}>{loadingId ? <b className="sp" /> : playing ? <Pause size={28} /> : <Play size={28} />}</button>
              <button className="ib" onClick={() => step(1)} aria-label="Next"><Next size={26} /></button>
              <button className={`ib${repeat !== 'off' ? ' g' : ''}`} onClick={() => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'))} aria-label="Repeat"><Repeat1 one={repeat === 'one'} /></button>
            </div>
            <button className="dlbig" onClick={() => download(null, cur)} disabled={dlId === cur.id}><Dl size={18} /> {dlId === cur.id ? 'Preparing…' : 'Download MP3 (320kbps)'}</button>
            {queue.length > 1 && (
              <div className="q"><h3>Up next</h3>
                {(() => { const i = queue.findIndex((t) => t.id === cur.id); return queue.slice(i + 1, i + 9).map((t) => rowOf(t, queue)) })()}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Styles (GPU-friendly: transform/opacity only for animation)        */
/* ------------------------------------------------------------------ */
const CSS = `
.mh{--g:#1ed760;--bg:rgba(255,255,255,.06);--tx2:#a1a8b8;max-width:820px;margin:0 auto;padding:6px 14px 130px;color:#fff}
.mh *{box-sizing:border-box}.mh button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.top h1{margin:8px 0 2px;font-size:30px;font-weight:900;letter-spacing:-.02em;background:linear-gradient(90deg,#1ed760,#7cf0a8);-webkit-background-clip:text;background-clip:text;color:transparent}
.top p{margin:0 0 14px;color:var(--tx2);font-size:13px}
.sbox{position:relative;z-index:5}
.sbox form{display:flex;align-items:center;gap:10px;padding:0 14px;height:50px;border-radius:999px;background:#fff;color:#0b0f19}
.sbox input{flex:1;min-width:0;border:0;outline:0;background:none;font-size:15px;color:#0b0f19;font-weight:600}
.sbox .x{color:#64748b;font-size:14px}
.sg{position:absolute;left:0;right:0;top:56px;margin:0;padding:6px;list-style:none;border-radius:16px;background:#181b26;border:1px solid rgba(255,255,255,.1);box-shadow:0 18px 40px rgba(0,0,0,.5)}
.sg button{display:flex;align-items:center;gap:10px;width:100%;padding:11px 12px;border-radius:10px;text-align:left;font-size:14px;color:#e2e8f0}
.sg button:active,.sg button:hover{background:var(--bg)}
.chips{display:flex;gap:8px;margin:14px 0 4px}
.chips button{padding:8px 16px;border-radius:999px;background:var(--bg);font-size:13px;font-weight:700}
.chips button.on{background:#fff;color:#0b0f19}.chips em{font-style:normal;margin-left:4px;opacity:.7}
.err{margin:10px 0;padding:10px 14px;border-radius:12px;background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.35);color:#fca5a5;font-size:13px}
.sec{margin-top:26px}.sec h2{display:flex;align-items:center;gap:8px;margin:0 0 12px;font-size:20px;font-weight:800;letter-spacing:-.01em}
.ms h2{color:#ffb454}
.empty{color:var(--tx2);font-size:14px}
.hs{display:flex;gap:14px;overflow-x:auto;margin:0 -14px;padding:2px 14px 8px;scroll-snap-type:x proximity;scrollbar-width:none}.hs::-webkit-scrollbar{display:none}
.card{flex:none;width:148px;text-align:left;scroll-snap-align:start;display:block;padding:10px;border-radius:14px;transition:background .2s,transform .15s}
.card:hover{background:var(--bg)}.card:active{transform:scale(.97)}
.card b{display:block;margin-top:10px;font-size:13.5px;font-weight:700;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.3}
.card small{display:block;margin-top:3px;font-size:12px;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.card.cur b{color:var(--g)}
.cardc{position:relative;display:block}.cardc .cv{width:100%;height:auto;aspect-ratio:1;border-radius:10px;box-shadow:0 8px 20px rgba(0,0,0,.4)}
.pb{position:absolute;right:8px;bottom:8px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--g);color:#000;opacity:0;transform:translateY(8px);transition:opacity .2s,transform .2s;font-style:normal}
.card:hover .pb,.card.cur .pb{opacity:1;transform:none}
@media (hover:none){.pb{opacity:1;transform:none;width:34px;height:34px}}
.cv{display:block;object-fit:cover;background:#1c2030;border-radius:8px}.cv.ph{aspect-ratio:1}
.list{display:flex;flex-direction:column}
.row{display:flex;align-items:center;gap:12px;padding:8px;border-radius:12px;cursor:pointer;content-visibility:auto;contain-intrinsic-size:64px;transition:background .15s}
.row:hover{background:var(--bg)}.row:active{background:rgba(255,255,255,.1)}
.rk{width:22px;text-align:center;font-weight:800;font-size:15px;color:var(--tx2);flex:none}.rk.top{color:#ffb454}
.cvw{position:relative;flex:none;width:48px;height:48px}.cvw .cv{width:48px;height:48px}
.meta{flex:1;min-width:0;display:block}.meta b{display:block;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.meta small{display:block;margin-top:2px;font-size:12px;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row.cur .meta b{color:var(--g)}
.dur{font-size:12px;color:var(--tx2);font-variant-numeric:tabular-nums}
@media (max-width:420px){.dur{display:none}}
.ib{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;color:var(--tx2);flex:none;transition:color .15s,transform .15s}
.ib:active{transform:scale(.88)}.ib.on{color:#ff4d6d}.ib.g{color:var(--g)}.ib:disabled{opacity:.6}
.sk{display:block;height:64px;border-radius:12px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.1),rgba(255,255,255,.05));background-size:200% 100%;animation:sh 1.2s linear infinite}
.card.sk{width:148px;height:200px}
@keyframes sh{to{background-position:-200% 0}}
.sp{display:block;width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.25);border-top-color:var(--g);animation:rot .7s linear infinite}
.cvw .sp{position:absolute;inset:0;margin:auto;width:20px;height:20px;background:rgba(0,0,0,.5)}
@keyframes rot{to{transform:rotate(360deg)}}
.eq{position:absolute;inset:0;border-radius:8px;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;gap:3px;padding:14px 0}
.eq u{width:4px;background:var(--g);border-radius:2px;height:100%;transform-origin:bottom;animation:eq .9s ease-in-out infinite}
.eq u:nth-child(2){animation-delay:.2s}.eq u:nth-child(3){animation-delay:.4s}
@keyframes eq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(.9)}}
/* mini player */
.mini{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:40;display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:16px;background:rgba(24,27,38,.96);border:1px solid rgba(255,255,255,.1);box-shadow:0 12px 32px rgba(0,0,0,.55);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);max-width:804px;margin:0 auto;overflow:hidden;cursor:pointer}
.mini .cv{width:44px;height:44px;flex:none}
.pp{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:#fff;color:#000;flex:none}.pp:active{transform:scale(.92)}
.pp.big{width:66px;height:66px;background:var(--g)}
.mini-bar{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,.1)}.mini-bar i{display:block;height:100%;background:var(--g)}
/* full player */
.np{position:fixed;inset:0;z-index:80;overflow-y:auto;background:#0b0f19;animation:up .28s cubic-bezier(.2,.8,.2,1)}
@keyframes up{from{transform:translateY(100%)}to{transform:none}}
.npbg{position:fixed;inset:0;background-size:cover;background-position:center;filter:blur(60px) brightness(.4) saturate(1.4);transform:scale(1.3);opacity:.9}
.npin{position:relative;max-width:460px;margin:0 auto;padding:calc(12px + env(safe-area-inset-top)) 22px calc(30px + env(safe-area-inset-bottom))}
.big{width:100%;height:auto;aspect-ratio:1;border-radius:16px;margin:10px 0 22px;box-shadow:0 24px 60px rgba(0,0,0,.6)}
.npt{display:flex;align-items:center;gap:10px}.npt>span{flex:1;min-width:0}.npt b{display:block;font-size:21px;font-weight:800;line-height:1.25}.npt small{color:var(--tx2);font-size:14px}
.seek{margin-top:16px}.seek div{display:flex;justify-content:space-between;font-size:11.5px;color:var(--tx2);margin-top:2px;font-variant-numeric:tabular-nums}
.seek input{-webkit-appearance:none;appearance:none;width:100%;height:5px;border-radius:3px;outline:0;background:linear-gradient(90deg,#fff var(--p),rgba(255,255,255,.22) var(--p))}
.seek input::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:#fff}
.seek input::-moz-range-thumb{width:14px;height:14px;border:0;border-radius:50%;background:#fff}
.ctl{display:flex;align-items:center;justify-content:space-between;margin:14px 0 18px}.ctl .ib{color:#fff}.ctl .ib.g{color:var(--g)}
.dlbig{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;height:48px;border-radius:999px;background:var(--g);color:#000;font-weight:800;font-size:14.5px}.dlbig:disabled{opacity:.7}
.q{margin-top:26px}.q h3{margin:0 0 8px;font-size:15px}
@media (prefers-reduced-motion:reduce){.np,.eq u,.sk,.sp{animation:none!important}}
`
