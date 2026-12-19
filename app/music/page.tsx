'use client'
import { memo, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as RME, type ReactNode } from 'react'

/* ------------------------------------------------------------------ */
/*  Types & helpers                                                    */
/* ------------------------------------------------------------------ */
type Track = { id: string; title: string; artist: string; views?: string; duration?: string; thumbnail?: string; url: string; searchCount?: number }
type Stream = Track & { src: string; saveToken?: string }
type Repeat = 'off' | 'all' | 'one'
type EQ = { bass: number; mid: number; treb: number; vol: number; preset: string }
type Graph = { ctx: AudioContext; bass: BiquadFilterNode; mid: BiquadFilterNode; treb: BiquadFilterNode; gain: GainNode; an: AnalyserNode }
type Lang = 'en' | 'si' | 'ar'
type UserInfo = { plan?: 'normal' | 'premium'; isOwner?: boolean; email?: string; name?: string }

const SHELVES = [
  { id: 'sinhala', title: 'Sinhala Top Hits', q: 'Sinhala Trending Songs 2026' },
  { id: 'dilu', title: 'DILU Beats', q: 'DILU Beats' },
  { id: 'global', title: 'Global Viral', q: 'Ed Sheeran The Weeknd Top Hits' },
]
const PRESETS: Record<string, [number, number, number]> = {
  Flat: [0, 0, 0], 'Bass Boost': [8, 0, 2], 'Super Bass': [12, -1, 3], Vocal: [-3, 5, 2], Treble: [-2, 1, 9], Party: [9, 2, 6],
}
const LS = { liked: 'heshan_liked_tracks', recent: 'heshan_recent_tracks', eq: 'heshan_eq_v1', lang: 'heshan_lang' }

const I18N: Record<Lang, { lockTitle: string; lockMsg: string; unlockBtn: string; close: string; back: string }> = {
  en: {
    lockTitle: 'Premium Feature',
    lockMsg: 'Normal users can stream music for free. Unlock Premium to download 320kbps MP3s.',
    unlockBtn: 'Unlock Premium',
    close: 'Close',
    back: 'Back',
  },
  si: {
    lockTitle: 'Premium විශේෂාංගයකි',
    lockMsg: 'සාමාන්‍ය (Normal) පරිශීලකයින්ට නොමිලේ සින්දු අහන්න පුළුවන්. 320kbps MP3 Download කරන්න Premium Unlock කරගන්න.',
    unlockBtn: 'Premium Unlock කරන්න',
    close: 'වසන්න',
    back: 'ආපසු',
  },
  ar: {
    lockTitle: 'ميزة بريميوم',
    lockMsg: 'يمكن للمستخدمين العاديين الاستماع إلى الموسيقى مجانًا. قم بترقية حسابك إلى بريميوم لتنزيل MP3 بجودة 320kbps.',
    unlockBtn: 'ترقية إلى بريميوم',
    close: 'إغلاق',
    back: 'رجوع',
  },
}

const detectLang = (): Lang => {
  try {
    const saved = (localStorage.getItem(LS.lang) || localStorage.getItem('lang') || localStorage.getItem('locale') || '').toLowerCase()
    const htmlLang = (document.documentElement.lang || '').toLowerCase()
    const v = saved || htmlLang
    if (v.startsWith('si')) return 'si'
    if (v.startsWith('ar')) return 'ar'
  } catch {}
  return 'en'
}

const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || '') as T } catch { return d } }
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
const clock = (s: number) => (Number.isFinite(s) && s >= 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00')
const post = (body: unknown) => fetch('/api/music/trending', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {})
const vid = (t: Track) => (/^[\w-]{11}$/.test(t.id) ? t.id : '')
const fastThumb = (t: Track) => (vid(t) ? `https://i.ytimg.com/vi/${vid(t)}/hqdefault.jpg` : t.thumbnail || '')

// Resolved-stream cache (30 min) so replays and "next track" start instantly
const cache = new Map<string, { at: number; s: Stream }>()
const inflight = new Map<string, Promise<Stream>>()
async function resolve(t: Track): Promise<Stream> {
  const hit = cache.get(t.id)
  if (hit && Date.now() - hit.at < 30 * 60_000) return hit.s
  const run = inflight.get(t.id) || (async () => {
    const p = new URLSearchParams({ url: t.url, title: t.title, artist: t.artist, quality: '320kbps' })
    const r = await fetch(`/api/music/download?${p}`)
    const d = await r.json()
    if (!r.ok || !d.downloadUrl) throw new Error(d.error || 'Could not load audio stream.')
    const s: Stream = {
      ...t,
      title: d.title && d.title !== 'Spotify Track' ? d.title : t.title,
      artist: d.artist || t.artist,
      thumbnail: t.thumbnail || d.thumbnail || '',
      src: d.downloadUrl,
      saveToken: d.saveToken,
    }
    cache.set(t.id, { at: Date.now(), s })
    return s
  })().finally(() => inflight.delete(t.id))
  inflight.set(t.id, run)
  return run
}

const I = ({ d, size = 20, fill }: { d: ReactNode; size?: number; fill?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>
)
type P = { size?: number }
const Play = (p: P) => <I {...p} fill d={<path d="M7 4.5v15l13-7.5-13-7.5Z" />} />
const Pause = (p: P) => <I {...p} fill d={<><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></>} />
const Next = (p: P) => <I {...p} fill d={<><path d="m5 4 10 8-10 8V4Z" /><path d="M19 5v14" stroke="currentColor" fill="none" /></>} />
const Prev = (p: P) => <I {...p} fill d={<><path d="M19 4 9 12l10 8V4Z" /><path d="M5 5v14" stroke="currentColor" fill="none" /></>} />
const Heart = ({ on, size }: { on?: boolean; size?: number }) => <I size={size} fill={on} d={<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11Z" />} />
const HomeIcon = (p: P) => <I {...p} d={<><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20h14V9.5" /></>} />
const Dl = (p: P) => <I {...p} d={<path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 20h16" />} />
const Lock = (p: P) => <I {...p} d={<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>} />
const Share = (p: P) => <I {...p} d={<><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></>} />
const Search = (p: P) => <I {...p} d={<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>} />
const Shuffle = (p: P) => <I {...p} d={<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />} />
const Repeat1 = ({ one, size }: { one?: boolean; size?: number }) => <I size={size} d={<><path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />{one && <path d="M11 10h1v4" />}</>} />
const BackArrow = (p: P) => <I {...p} d={<path d="m15 18-6-6 6-6" />} />
const Flame = (p: P) => <I {...p} d={<path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-7-1 2-2 3-3 3 0-4-2-7-5-9 0 4-3 6-3 11 0 5 3 9 7 9Z" />} />
const Sliders = (p: P) => <I {...p} d={<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />} />

/* ------------------------------------------------------------------ */
/*  Small components                                                   */
/* ------------------------------------------------------------------ */
function Thumb({ t, cls = '' }: { t: Track; cls?: string }) {
  const [src, setSrc] = useState(fastThumb(t))
  useEffect(() => setSrc(fastThumb(t)), [t.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!src) return <span className={`im ph ${cls}`} />
  return (
    <img
      className={`im ${cls}`}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setSrc((s) => (s !== t.thumbnail && t.thumbnail ? t.thumbnail : ''))}
    />
  )
}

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
  if (!full) return <div className="bar"><i style={{ width: `${pct}%` }} /></div>
  return (
    <div className="seek">
      <input type="range" min={0} max={d || 0} step={0.5} value={t} aria-label="Seek" style={{ ['--p' as any]: `${pct}%` }}
        onChange={(e) => { if (audio.current) audio.current.currentTime = Number(e.target.value) }} />
      <div><span>{clock(t)}</span><span>{clock(d)}</span></div>
    </div>
  )
}

function Viz({ an, playing }: { an: AnalyserNode | null; playing: boolean }) {
  const cv = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const c = cv.current
    if (!c || !an || !playing) return
    const g = c.getContext('2d')!
    const data = new Uint8Array(an.frequencyBinCount)
    let raf = 0
    const draw = () => {
      an.getByteFrequencyData(data)
      const W = c.width, H = c.height, n = 36, w = W / n
      g.clearRect(0, 0, W, H)
      for (let i = 0; i < n; i++) {
        const v = data[Math.floor((i / n) * data.length * 0.8)] / 255
        const h = Math.max(4, v * H)
        g.fillStyle = `hsl(${140 - v * 60},90%,${50 + v * 15}%)`
        g.fillRect(i * w + 2, H - h, w - 4, h)
      }
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [an, playing])
  if (an) return <canvas ref={cv} className="viz" width={720} height={90} />
  return <div className={`viz css${playing ? ' on' : ''}`}>{Array.from({ length: 28 }, (_, i) => <u key={i} style={{ animationDelay: `${(i * 97) % 700}ms`, animationDuration: `${600 + ((i * 53) % 500)}ms` }} />)}</div>
}

type CardProps = {
  t: Track; rank?: number; badge?: string; cur: boolean; playing: boolean; loading: boolean
  liked: boolean; busyDl: boolean; isPremium: boolean; audio: React.RefObject<HTMLAudioElement | null>
  onPlay: () => void; onLike: (e: RME, t: Track) => void; onDl: (e: RME, t: Track) => void; onShare: (e: RME, t: Track) => void
}
const VCard = memo(function VCard({ t, rank, badge, cur, playing, loading, liked, busyDl, isPremium, audio, onPlay, onLike, onDl, onShare }: CardProps) {
  return (
    <article className={`vc${cur ? ' cur' : ''}${cur && playing ? ' on' : ''}`}>
      <div className="th" onClick={onPlay} role="button" tabIndex={0} aria-label={`Play ${t.title}`} onKeyDown={(e) => e.key === 'Enter' && onPlay()}>
        <Thumb t={t} />
        <span className="shade" />
        {rank != null && <span className={`rank${rank <= 3 ? ' top' : ''}`}>#{rank}</span>}
        {t.duration && <span className="tm">{t.duration}</span>}
        <span className="ov">
          {loading ? <b className="sp" /> : (
            <i className="pbtn">{cur && playing ? <Pause size={26} /> : <Play size={26} />}</i>
          )}
        </span>
        {cur && playing && <span className="eqb"><u /><u /><u /><u /></span>}
        {cur && <Progress audio={audio} />}
      </div>
      <div className="inf">
        <b title={t.title}>{t.title}</b>
        <small>{t.artist}{badge ? ` • ${badge}` : t.views ? ` • ${t.views}` : ''}</small>
      </div>
      <div className="act">
        <button className={liked ? 'on' : ''} onClick={(e) => onLike(e, t)} aria-label="Like"><Heart on={liked} size={18} /><span>{liked ? 'Liked' : 'Like'}</span></button>
        <button className={`dl${!isPremium ? ' locked' : ''}`} onClick={(e) => onDl(e, t)} disabled={busyDl} aria-label="Download MP3">
          {busyDl ? <b className="sp" /> : isPremium ? <Dl size={18} /> : <Lock size={16} />}
          <span>MP3</span>
        </button>
        <button onClick={(e) => onShare(e, t)} aria-label="Share"><Share size={17} /><span>Share</span></button>
      </div>
    </article>
  )
})

const SkCard = () => <div className="vc sk"><div className="th" /><div className="inf"><b /><small /></div></div>

function Section({ title, icon, list, render, cls = '', max = 6 }: { title: string; icon?: ReactNode; list?: Track[]; render: (t: Track, i: number) => ReactNode; cls?: string; max?: number }) {
  const [all, setAll] = useState(false)
  return (
    <section className={`sec ${cls}`}>
      <h2>{icon}{title}</h2>
      <div className="grid">
        {list ? (all ? list : list.slice(0, max)).map(render) : Array.from({ length: 3 }, (_, i) => <SkCard key={i} />)}
      </div>
      {list && list.length > max && <button className="more" onClick={() => setAll((v) => !v)}>{all ? 'Show less' : `Show all ${list.length}`}</button>}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function MusicHub() {
  const audio = useRef<HTMLAudioElement | null>(null)
  const wrap = useRef<HTMLDivElement | null>(null)
  const skipSuggest = useRef(false)
  const graph = useRef<Graph | null>(null)
  const fxRef = useRef(false)
  const mergedRef = useRef(false)

  const [lang, setLang] = useState<Lang>('en')
  const [user, setUser] = useState<UserInfo | null>(null)
  const [premiumModal, setPremiumModal] = useState(false)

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
  const [toast, setToast] = useState('')

  const [fx, setFx] = useState(false)
  const [an, setAn] = useState<AnalyserNode | null>(null)
  const [eq, setEq] = useState<EQ>({ bass: 0, mid: 0, treb: 0, vol: 100, preset: 'Flat' })
  const [fxOpen, setFxOpen] = useState(false)

  const t = I18N[lang]
  const isPremium = Boolean(user?.isOwner || user?.plan === 'premium')
  const likedIds = useMemo(() => new Set(liked.map((x) => x.id)), [liked])
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2200) }

  /* ---- initial data (parallel fetch for fast loading) ---- */
  useEffect(() => {
    setLang(detectLang())
    setLiked(read(LS.liked, []))
    setRecent(read(LS.recent, []))
    const saved = read<EQ | null>(LS.eq, null)
    if (saved) setEq(saved)

    fetch('/api/auth', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.user) setUser(d.user) })
      .catch(() => {})

    fetch('/api/music/trending', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setTrending(Array.isArray(d?.tracks) ? d.tracks : []))
      .catch(() => setTrending([]))

    SHELVES.forEach((s) => {
      fetch(`/api/music/search?q=${encodeURIComponent(s.q)}`)
        .then((r) => r.json())
        .then((d) => setShelves((p) => ({ ...p, [s.id]: d?.tracks || [] })))
        .catch(() => setShelves((p) => ({ ...p, [s.id]: [] })))
    })
  }, [])

  // Fallback so "Most Searched" is never empty (runs once)
  useEffect(() => {
    if (mergedRef.current) return
    if (trending && trending.length < 3 && shelves.sinhala?.length) {
      mergedRef.current = true
      setTrending((p) => [...(p || []), ...shelves.sinhala.filter((s) => !(p || []).some((x) => x.id === s.id))])
    }
  }, [trending, shelves.sinhala])

  /* ---- suggestions ---- */
  useEffect(() => {
    if (skipSuggest.current) { skipSuggest.current = false; return }
    const q = query.trim()
    if (q.length < 2 || /^https?:|youtu|spotify\.com/i.test(q)) { setSugg([]); return }
    const ac = new AbortController()
    const id = setTimeout(() => {
      fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal: ac.signal })
        .then((r) => r.json())
        .then((d) => setSugg(d?.suggestions || []))
        .catch(() => {})
    }, 180)
    return () => { clearTimeout(id); ac.abort() }
  }, [query])
  useEffect(() => {
    const h = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setSugg([]) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  /* ---- Sound FX (Web Audio equalizer) ---- */
  const srcFor = (s: Stream) => (fxRef.current && s.saveToken ? `/api/music/play?t=${encodeURIComponent(s.saveToken)}` : s.src)

  const buildGraph = () => {
    if (graph.current) return graph.current
    const a = audio.current!
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    const node = ctx.createMediaElementSource(a)
    const f = (type: BiquadFilterType, freq: number) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = freq; return b }
    const bass = f('lowshelf', 90), mid = f('peaking', 1200), treb = f('highshelf', 8000)
    mid.Q.value = 0.9
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14; comp.ratio.value = 4
    const gain = ctx.createGain(), an2 = ctx.createAnalyser()
    an2.fftSize = 256; an2.smoothingTimeConstant = 0.8
    node.connect(bass); bass.connect(mid); mid.connect(treb); treb.connect(comp); comp.connect(gain); gain.connect(an2); an2.connect(ctx.destination)
    graph.current = { ctx, bass, mid, treb, gain, an: an2 }
    setAn(an2)
    return graph.current
  }

  const enableFx = async () => {
    const a = audio.current
    if (!a) return
    if (!cur?.saveToken) { say('Play a song first, then enable Sound FX'); return }
    fxRef.current = true; setFx(true)
    const pos = a.currentTime, was = !a.paused
    a.src = srcFor(cur)
    a.currentTime = pos
    try { buildGraph(); await graph.current!.ctx.resume() } catch { say('Sound FX is not supported on this browser'); fxRef.current = false; setFx(false); return }
    if (was) a.play().catch(() => {})
  }

  useEffect(() => {
    const g = graph.current
    if (!g) return
    g.bass.gain.value = eq.bass; g.mid.gain.value = eq.mid; g.treb.gain.value = eq.treb; g.gain.gain.value = eq.vol / 100
  }, [eq, fx])
  useEffect(() => { write(LS.eq, eq) }, [eq])

  /* ---- playback ---- */
  const startStream = useCallback((s: Stream) => {
    setCur(s)
    const a = audio.current
    if (!a) return
    a.src = srcFor(s)
    graph.current?.ctx.resume()
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    setRecent((p) => { const n = [s, ...p.filter((x) => x.id !== s.id)].slice(0, 12); write(LS.recent, n); return n })
    post({ action: 'record_play', track: s })
  }, [])

  const play = useCallback(async (tr: Track, list?: Track[]) => {
    if (cur?.id === tr.id && audio.current) {
      audio.current.paused ? audio.current.play() : audio.current.pause()
      return
    }
    setError('')
    setLoadingId(tr.id)
    if (list) setQueue(list)
    setCur({ ...tr, src: '' })
    try {
      startStream(await resolve(tr))
    } catch (e: any) {
      setError(e?.message || 'Network error while loading audio.')
    } finally {
      setLoadingId('')
    }
  }, [cur?.id, startStream])

  const step = useCallback((dir: 1 | -1, auto = false) => {
    if (!queue.length) return
    const i = queue.findIndex((x) => x.id === cur?.id)
    if (auto && repeat === 'one' && audio.current) { audio.current.currentTime = 0; audio.current.play(); return }
    let n = shuffle && queue.length > 1 ? (i + 1 + Math.floor(Math.random() * (queue.length - 1))) % queue.length : i + dir
    if (n >= queue.length || n < 0) { if (auto && repeat === 'off') { setPlaying(false); return } n = (n + queue.length) % queue.length }
    play(queue[n])
  }, [queue, cur?.id, repeat, shuffle, play])
  const stepRef = useRef(step); stepRef.current = step

  useEffect(() => {
    if (!cur?.src || !queue.length) return
    const i = queue.findIndex((x) => x.id === cur.id)
    const nxt = queue[(i + 1) % queue.length]
    if (nxt && nxt.id !== cur.id) { const id = setTimeout(() => resolve(nxt).catch(() => {}), 2500); return () => clearTimeout(id) }
  }, [cur, queue])

  useEffect(() => {
    if (!cur || !('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    ms.metadata = new MediaMetadata({ title: cur.title, artist: cur.artist, album: 'HESHAN OFC Music Hub', artwork: [{ src: fastThumb(cur), sizes: '480x360', type: 'image/jpeg' }] })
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

  const like = useCallback((e: RME, tr: Track) => {
    e.stopPropagation()
    setLiked((p) => { const n = p.some((x) => x.id === tr.id) ? p.filter((x) => x.id !== tr.id) : [tr, ...p]; write(LS.liked, n); return n })
  }, [])

  const download = useCallback(async (e: RME | null, tr: Track) => {
    e?.stopPropagation()
    if (!isPremium) {
      setLang(detectLang())
      setPremiumModal(true)
      return
    }
    setDlId(tr.id); setError('')
    try {
      const s = await resolve(tr)
      const a = document.createElement('a')
      a.href = s.saveToken ? `/api/stream?t=${encodeURIComponent(s.saveToken)}` : s.src
      a.download = `${s.title}.mp3`; a.rel = 'noopener'
      document.body.appendChild(a); a.click(); a.remove()
      say('Download started ⬇')
    } catch (er: any) { setError(er?.message || 'Download failed.') } finally { setDlId('') }
  }, [isPremium])

  const share = useCallback(async (e: RME, tr: Track) => {
    e.stopPropagation()
    try {
      if (navigator.share) await navigator.share({ title: tr.title, text: `${tr.title} – ${tr.artist}`, url: location.origin + '/music' })
      else { await navigator.clipboard.writeText(`${tr.title} – ${tr.artist}\n${location.origin}/music`); say('Link copied') }
    } catch {}
  }, [])

  const cardOf = (tr: Track, list: Track[], rank?: number, badge?: string) => (
    <VCard
      key={tr.id} t={tr} rank={rank} badge={badge} audio={audio}
      cur={cur?.id === tr.id} playing={playing} loading={loadingId === tr.id}
      liked={likedIds.has(tr.id)} busyDl={dlId === tr.id} isPremium={isPremium}
      onPlay={() => play(tr, list)} onLike={like} onDl={download} onShare={share}
    />
  )

  return (
    <div className="mh">
      <style>{CSS}</style>
      <audio ref={audio} playsInline preload="auto"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => stepRef.current(1, true)}
        onError={() => cur?.src && setError('Playback failed. Try another version of this song.')} />

      {/* Polished Hero Header + Glass Search + Segmented Tabs */}
      <header className="top">
        <div className="hero-badge">
          <span className="hdot" />
          <span>HESHAN OFC STUDIO</span>
          <i className="hsep" />
          <span className="hhi">320KBPS</span>
        </div>

        <h1>Music Hub</h1>
        <p>Stream free • Download 320kbps MP3 with Premium</p>

        <div className="sbox" ref={wrap}>
          <form onSubmit={(e) => { e.preventDefault(); search() }}>
            <span className="sico"><Search size={18} /></span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search songs, artists or paste link..."
              enterKeyHint="search"
              autoComplete="off"
              spellCheck={false}
            />
            {query && (
              <button type="button" className="x" onClick={() => { setQuery(''); setResults(null); setSugg([]) }} aria-label="Clear">
                ✕
              </button>
            )}
          </form>
          {sugg.length > 0 && (
            <ul className="sg">
              {sugg.map((s) => (
                <li key={s}>
                  <button type="button" onClick={() => search(s)}>
                    <Search size={14} />
                    <span>{s}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav className="tabs-shell" aria-label="Music sections">
          <button
            type="button"
            className={tab === 'home' && !results ? 'on' : ''}
            onClick={() => { setTab('home'); setResults(null); setQuery('') }}
          >
            <HomeIcon size={16} />
            <span>Home</span>
          </button>
          <button
            type="button"
            className={tab === 'liked' ? 'on' : ''}
            onClick={() => { setTab('liked'); setResults(null) }}
          >
            <Heart on={tab === 'liked'} size={16} />
            <span>Liked</span>
            {liked.length > 0 && <em>{liked.length}</em>}
          </button>
        </nav>
      </header>

      {error && <div className="err" role="alert">{error}</div>}

      {tab === 'liked' ? (
        <section className="sec"><h2>Liked Songs</h2>
          {liked.length ? <div className="grid">{liked.map((tr) => cardOf(tr, liked))}</div> : <p className="empty">Tap ♥ on any song to save it here.</p>}
        </section>
      ) : (
        <>
          {(searching || results) && (
            <Section title={searching ? 'Searching…' : `Results for “${query}”`} list={searching ? undefined : results!} max={12} render={(tr) => cardOf(tr, results!)} />
          )}
          {!results && !searching && (
            <>
              {recent.length > 0 && <Section title="Recently Played" list={recent} render={(tr) => cardOf(tr, recent)} />}
              {SHELVES.map((s) => {
                const l = shelves[s.id]
                return <Section key={s.id} title={s.title} list={l} render={(tr) => cardOf(tr, l!)} />
              })}
            </>
          )}
        </>
      )}

      <Section cls="ms" title="Most Searched on HESHAN OFC" icon={<Flame size={22} />} max={9} list={trending?.slice(0, 18)}
        render={(tr) => cardOf(tr, trending!, (trending || []).findIndex((x) => x.id === tr.id) + 1, tr.searchCount ? `${tr.searchCount} searches` : undefined)} />

      {toast && <div className="toast" role="status">{toast}</div>}

      {/* Mini player */}
      {cur && !open && (
        <div className="mini" onClick={() => setOpen(true)}>
          <span className="mth"><Thumb t={cur} /></span>
          <span className="meta"><b>{cur.title}</b><small>{loadingId === cur.id ? 'Loading…' : cur.artist}</small></span>
          <button className={`ib${likedIds.has(cur.id) ? ' on' : ''}`} onClick={(e) => like(e, cur)} aria-label="Like"><Heart on={likedIds.has(cur.id)} /></button>
          <button className="pp" onClick={(e) => { e.stopPropagation(); audio.current?.paused ? audio.current.play() : audio.current?.pause() }} aria-label="Play/Pause">
            {loadingId === cur.id ? <b className="sp" /> : playing ? <Pause /> : <Play />}
          </button>
          <Progress audio={audio} />
        </div>
      )}

      {/* Full-screen player with visible Back button below navbar */}
      {cur && open && (
        <div className="np" role="dialog" aria-label="Now playing">
          <div className="npbg" style={{ backgroundImage: `url(${fastThumb(cur)})` }} />
          <div className="npin">
            <div className="nptop">
              <button className="backbtn" onClick={() => setOpen(false)} aria-label={t.back}>
                <BackArrow size={20} />
                <span>{t.back}</span>
              </button>
              <span className="np-label">NOW PLAYING</span>
              <i className="np-sp" />
            </div>
            <div className={`art${playing ? ' on' : ''}`}>
              <Thumb t={cur} />
              <span className="shade" />
              <Viz an={an} playing={playing} />
            </div>
            <div className="npt">
              <span><b>{cur.title}</b><small>{loadingId === cur.id ? 'Loading audio…' : cur.artist}</small></span>
              <button className={`ib${likedIds.has(cur.id) ? ' on' : ''}`} onClick={(e) => like(e, cur)}><Heart on={likedIds.has(cur.id)} size={24} /></button>
            </div>
            <Progress audio={audio} full />
            <div className="ctl">
              <button className={`ib${shuffle ? ' g' : ''}`} onClick={() => setShuffle((s) => !s)} aria-label="Shuffle"><Shuffle /></button>
              <button className="ib" onClick={() => step(-1)} aria-label="Previous"><Prev size={28} /></button>
              <button className="pp big" onClick={() => (audio.current?.paused ? audio.current.play() : audio.current?.pause())}>
                {loadingId ? <b className="sp dark" /> : playing ? <Pause size={30} /> : <Play size={30} />}
              </button>
              <button className="ib" onClick={() => step(1)} aria-label="Next"><Next size={28} /></button>
              <button className={`ib${repeat !== 'off' ? ' g' : ''}`} onClick={() => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'))} aria-label="Repeat"><Repeat1 one={repeat === 'one'} /></button>
            </div>

            <div className="btns">
              <button className="dlbig" onClick={() => download(null, cur)} disabled={dlId === cur.id}>
                {isPremium ? <Dl size={18} /> : <Lock size={16} />}
                <span>{dlId === cur.id ? 'Preparing…' : 'Download MP3'}</span>
              </button>
              <button className={`fxb${fxOpen ? ' on' : ''}`} onClick={() => setFxOpen((v) => !v)}><Sliders size={18} /> Sound</button>
            </div>

            {fxOpen && (
              <div className="fx">
                {!fx ? (
                  <>
                    <p>🎚️ Bass, Mid & Treble පාලනය කරන්න Sound FX on කරන්න. (සින්දුව අපේ server හරහා stream වෙනවා.)</p>
                    <button className="dlbig" onClick={enableFx}>Enable Sound FX</button>
                  </>
                ) : (
                  <>
                    <div className="pre">{Object.keys(PRESETS).map((k) => (
                      <button key={k} className={eq.preset === k ? 'on' : ''} onClick={() => setEq((e) => ({ ...e, bass: PRESETS[k][0], mid: PRESETS[k][1], treb: PRESETS[k][2], preset: k }))}>{k}</button>
                    ))}</div>
                    {([['bass', '🔊 Bass', -12, 12], ['mid', '🎤 Mid / Vocal', -12, 12], ['treb', '✨ Treble', -12, 12], ['vol', '🔈 Volume', 0, 150]] as const).map(([k, label, mn, mx]) => (
                      <label key={k} className="sl"><span>{label}<em>{k === 'vol' ? `${eq.vol}%` : `${eq[k] > 0 ? '+' : ''}${eq[k]} dB`}</em></span>
                        <input type="range" min={mn} max={mx} step={1} value={eq[k]} style={{ ['--p' as any]: `${((eq[k] - mn) / (mx - mn)) * 100}%` }}
                          onChange={(e) => setEq((v) => ({ ...v, [k]: Number(e.target.value), preset: 'Custom' }))} />
                      </label>
                    ))}
                    <button className="rst" onClick={() => setEq({ bass: 0, mid: 0, treb: 0, vol: 100, preset: 'Flat' })}>Reset</button>
                  </>
                )}
              </div>
            )}

            {queue.length > 1 && (
              <div className="q"><h3>Up next</h3>
                {(() => {
                  const i = queue.findIndex((x) => x.id === cur.id)
                  return queue.slice(i + 1, i + 9).map((tr) => (
                    <button key={tr.id} className="qi" onClick={() => play(tr)}><span className="qth"><Thumb t={tr} /></span><span className="meta"><b>{tr.title}</b><small>{tr.artist}</small></span><span className="dur">{tr.duration}</span></button>
                  ))
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Multi-language Premium Lock Modal */}
      {premiumModal && (
        <div className="pm-ov" role="dialog" aria-modal="true" dir={lang === 'ar' ? 'rtl' : 'ltr'} onClick={() => setPremiumModal(false)}>
          <div className="pm-card" onClick={(e) => e.stopPropagation()}>
            <div className="pm-ico"><Lock size={26} /></div>
            <h3>{t.lockTitle}</h3>
            <p>{t.lockMsg}</p>
            <button className="pm-btn" onClick={() => setPremiumModal(false)}>{t.unlockBtn}</button>
            <button className="pm-close" onClick={() => setPremiumModal(false)}>{t.close}</button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Styles                                                             */
/* ------------------------------------------------------------------ */
const CSS = `
.mh{--g:#1ed760;--bg:rgba(255,255,255,.06);--tx2:#a1a8b8;max-width:1120px;margin:0 auto;padding:12px 14px 140px;color:#fff}
.mh *{box-sizing:border-box}.mh button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}

/* --- Polished Hero Header, Search & Tabs --- */
.top{position:relative;z-index:50;padding:18px 16px 16px;border-radius:24px;
  background:linear-gradient(180deg,rgba(24,20,30,.72),rgba(10,12,20,.65));
  border:1px solid rgba(255,255,255,.08);
  box-shadow:0 20px 50px -20px rgba(0,0,0,.75),0 1px 0 rgba(255,255,255,.06) inset;
  backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
.hero-badge{display:inline-flex;align-items:center;gap:8px;padding:5px 12px;border-radius:999px;margin-bottom:10px;
  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);
  font-size:10px;font-weight:800;letter-spacing:.08em;color:#cbd5e1}
.hdot{width:6px;height:6px;border-radius:50%;background:#ef4444;box-shadow:0 0 8px #ef4444}
.hsep{width:3px;height:3px;border-radius:50%;background:#64748b}
.hhi{color:var(--g)}
.top h1{margin:0 0 4px;font-size:32px;font-weight:900;letter-spacing:-.025em;line-height:1.1;
  background:linear-gradient(95deg,#1ed760 0%,#7cf0a8 55%,#ffffff 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent}
.top p{margin:0 0 16px;color:#94a3b8;font-size:13px;font-weight:500}

.sbox{position:relative;z-index:60;width:100%}
.sbox form{display:flex;align-items:center;gap:10px;padding:0 12px 0 14px;height:50px;border-radius:16px;
  background:rgba(4,7,15,.88);border:1px solid rgba(255,255,255,.14);
  box-shadow:0 8px 24px rgba(0,0,0,.4);transition:border-color .2s,box-shadow .2s}
.sbox form:focus-within{border-color:rgba(30,215,96,.65);box-shadow:0 0 0 3px rgba(30,215,96,.15)}
.sico{display:grid;place-items:center;color:#64748b;flex:none}
.sbox form:focus-within .sico{color:var(--g)}
.sbox input{flex:1;min-width:0;border:0;outline:0;background:none;font-size:14.5px;color:#f8fafc;font-weight:500}
.sbox input::placeholder{color:#64748b}
.sbox .x{width:28px;height:28px;display:grid;place-items:center;border-radius:8px;background:rgba(255,255,255,.08);color:#cbd5e1;font-size:12px}
.sbox .x:active{transform:scale(.9)}

.sg{position:absolute;left:0;right:0;top:56px;z-index:100;margin:0;padding:6px;list-style:none;border-radius:16px;
  background:#111623;border:1px solid rgba(255,255,255,.14);box-shadow:0 24px 55px rgba(0,0,0,.85)}
.sg button{display:flex;align-items:center;gap:10px;width:100%;padding:11px 12px;border-radius:10px;text-align:left;font-size:13.5px;color:#e2e8f0}
.sg button span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sg button:active,.sg button:hover{background:rgba(255,255,255,.09);color:#fff}

.tabs-shell{position:relative;z-index:1;display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:12px;padding:4px;
  border-radius:14px;background:rgba(4,7,15,.72);border:1px solid rgba(255,255,255,.08)}
.tabs-shell button{display:flex;align-items:center;justify-content:center;gap:7px;height:40px;border-radius:10px;
  font-size:13.5px;font-weight:700;color:#94a3b8;transition:background .2s,color .2s,transform .15s}
.tabs-shell button:active{transform:scale(.97)}
.tabs-shell button.on{background:linear-gradient(135deg,#1ed760,#16a34a);color:#041309;box-shadow:0 6px 18px -6px rgba(30,215,96,.6)}
.tabs-shell em{font-style:normal;padding:1px 7px;border-radius:999px;font-size:11px;background:rgba(255,255,255,.16);color:#fff}
.tabs-shell button.on em{background:rgba(0,0,0,.22);color:#041309}

.err{margin:12px 0;padding:10px 14px;border-radius:12px;background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.35);color:#fca5a5;font-size:13px}
.toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:10050;padding:10px 18px;border-radius:999px;background:#fff;color:#000;font-size:13px;font-weight:700;box-shadow:0 10px 30px rgba(0,0,0,.5);animation:pop .25s}
@keyframes pop{from{opacity:0;transform:translate(-50%,10px)}}
.sec{margin-top:26px}.sec h2{display:flex;align-items:center;gap:8px;margin:0 0 14px;font-size:20px;font-weight:800;letter-spacing:-.01em}
.ms h2{color:#ffb454}.empty{color:var(--tx2);font-size:14px}
.more{display:block;margin:14px auto 0;padding:9px 22px;border-radius:999px;background:var(--bg);font-size:13px;font-weight:700}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:22px 16px}
.vc{display:flex;flex-direction:column;gap:10px;content-visibility:auto;contain-intrinsic-size:320px}
.th{position:relative;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#151926;cursor:pointer;isolation:isolate;box-shadow:0 8px 24px rgba(0,0,0,.35);transition:transform .25s}
.th:hover{transform:translateY(-3px)}.th:active{transform:scale(.985)}
.im{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s}
.th:hover .im{transform:scale(1.05)}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.05) 40%,rgba(0,0,0,.65));pointer-events:none}
.tm{position:absolute;right:8px;bottom:10px;padding:2px 7px;border-radius:6px;background:rgba(0,0,0,.78);font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}
.rank{position:absolute;left:10px;top:10px;min-width:34px;padding:3px 9px;border-radius:999px;background:rgba(0,0,0,.7);backdrop-filter:blur(6px);font-weight:900;font-size:13px;text-align:center}
.rank.top{background:linear-gradient(135deg,#ffd45c,#ff8a3d);color:#1a0f00}
.ov{position:absolute;inset:0;display:grid;place-items:center}
.pbtn{width:62px;height:62px;border-radius:50%;display:grid;place-items:center;background:rgba(30,215,96,.95);color:#000;font-style:normal;box-shadow:0 8px 28px rgba(30,215,96,.45);opacity:0;transform:scale(.7);transition:opacity .2s,transform .25s cubic-bezier(.3,1.6,.5,1)}
.th:hover .pbtn,.vc.cur .pbtn{opacity:1;transform:none}
@media (hover:none){.pbtn{opacity:.95;transform:none;width:54px;height:54px}}
.vc.on .pbtn{opacity:0;transform:scale(.8)}.vc.on .th:hover .pbtn{opacity:1;transform:none}
.vc.cur .th::after{content:"";position:absolute;inset:0;border-radius:16px;box-shadow:inset 0 0 0 3px var(--g);pointer-events:none;z-index:3}
.vc.on .th::after{animation:ring 1.6s ease-in-out infinite}
@keyframes ring{50%{opacity:.35}}
.vc.on .im{animation:kb 14s ease-in-out infinite alternate}
@keyframes kb{from{transform:scale(1)}to{transform:scale(1.14) translate(-1.5%,-1%)}}
.eqb{position:absolute;left:12px;bottom:12px;display:flex;align-items:flex-end;gap:3px;height:22px;z-index:2}
.eqb u{width:5px;height:100%;border-radius:2px;background:var(--g);transform-origin:bottom;animation:eq .8s ease-in-out infinite}
.eqb u:nth-child(2){animation-delay:.15s}.eqb u:nth-child(3){animation-delay:.3s}.eqb u:nth-child(4){animation-delay:.45s}
@keyframes eq{0%,100%{transform:scaleY(.2)}50%{transform:scaleY(1)}}
.bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.18);z-index:4}.bar i{display:block;height:100%;background:var(--g);border-radius:0 2px 2px 0}
.inf{padding:0 4px}.inf b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:15px;font-weight:700;line-height:1.35}
.inf small{display:block;margin-top:3px;font-size:12.5px;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vc.cur .inf b{color:var(--g)}
.act{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.act button{display:flex;align-items:center;justify-content:center;gap:6px;height:40px;border-radius:12px;background:var(--bg);font-size:12.5px;font-weight:700;color:#d6dbe8;transition:background .15s,transform .15s}
.act button:active{transform:scale(.95)}.act button:hover{background:rgba(255,255,255,.11)}
.act .on{color:#ff4d6d;background:rgba(255,77,109,.14)}.act .dl{background:rgba(30,215,96,.14);color:var(--g)}.act .dl.locked{background:rgba(245,158,11,.15);color:#fbbf24}.act button:disabled{opacity:.6}
.vc.sk .th{background:linear-gradient(90deg,#151926,#1f2538,#151926);background-size:200% 100%;animation:sh 1.2s linear infinite}
.vc.sk b,.vc.sk small{display:block;height:14px;border-radius:6px;background:rgba(255,255,255,.07);margin-top:6px}.vc.sk small{width:50%}
@keyframes sh{to{background-position:-200% 0}}
.sp{display:block;width:24px;height:24px;border-radius:50%;border:3px solid rgba(255,255,255,.25);border-top-color:var(--g);animation:rot .7s linear infinite}
.sp.dark{border-color:rgba(0,0,0,.25);border-top-color:#000}
.act .sp{width:16px;height:16px;border-width:2px}
@keyframes rot{to{transform:rotate(360deg)}}
/* mini player */
.mini{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:40;display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:18px;background:rgba(24,27,38,.96);border:1px solid rgba(255,255,255,.1);box-shadow:0 12px 32px rgba(0,0,0,.55);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);max-width:1000px;margin:0 auto;overflow:hidden;cursor:pointer}
.mth{position:relative;flex:none;width:76px;aspect-ratio:16/9;border-radius:8px;overflow:hidden}
.meta{flex:1;min-width:0;display:block;text-align:left}.meta b{display:block;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.meta small{display:block;margin-top:2px;font-size:12px;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ib{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:var(--tx2);flex:none;transition:color .15s,transform .15s}
.ib:active{transform:scale(.88)}.ib.on{color:#ff4d6d}.ib.g{color:var(--g)}
.pp{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:#fff;color:#000;flex:none}.pp:active{transform:scale(.92)}
.pp.big{width:70px;height:70px;background:var(--g);box-shadow:0 10px 30px rgba(30,215,96,.4)}
.mini .bar{height:3px}
/* full-screen player */
.np{position:fixed;inset:0;z-index:9999;overflow-y:auto;background:#0b0f19;animation:up .28s cubic-bezier(.2,.8,.2,1)}
@keyframes up{from{transform:translateY(100%)}to{transform:none}}
.npbg{position:fixed;inset:0;background-size:cover;background-position:center;filter:blur(70px) brightness(.45) saturate(1.6);transform:scale(1.4);opacity:.9}
.npin{position:relative;max-width:640px;margin:0 auto;padding:calc(78px + env(safe-area-inset-top)) 18px calc(36px + env(safe-area-inset-bottom))}
.nptop{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.backbtn{display:inline-flex;align-items:center;gap:4px;padding:7px 14px 7px 8px;border-radius:999px;background:rgba(255,255,255,.16);backdrop-filter:blur(10px);color:#fff;font-size:13.5px;font-weight:700}
.backbtn:active{transform:scale(.94)}
.np-label{font-size:11px;letter-spacing:.18em;color:#e2e8f0;font-weight:800}
.np-sp{width:70px}
.art{position:relative;aspect-ratio:16/9;border-radius:20px;overflow:hidden;margin:8px 0 20px;box-shadow:0 30px 70px rgba(0,0,0,.65);transition:box-shadow .4s}
.art.on{box-shadow:0 30px 80px rgba(30,215,96,.28),0 0 0 2px rgba(30,215,96,.5)}
.art.on .im{animation:kb 16s ease-in-out infinite alternate}
.viz{position:absolute;left:0;right:0;bottom:0;width:100%;height:64px;z-index:2}
.viz.css{display:flex;align-items:flex-end;gap:3px;padding:0 10px 8px}
.viz.css u{flex:1;height:100%;border-radius:2px;background:linear-gradient(0deg,#1ed760,#7cf0a8);transform:scaleY(.08);transform-origin:bottom}
.viz.css.on u{animation:eq 700ms ease-in-out infinite}
.npt{display:flex;align-items:center;gap:10px}.npt>span{flex:1;min-width:0}.npt b{display:block;font-size:21px;font-weight:800;line-height:1.25}.npt small{color:var(--tx2);font-size:14px}
.seek{margin-top:16px}.seek div{display:flex;justify-content:space-between;font-size:11.5px;color:var(--tx2);margin-top:2px;font-variant-numeric:tabular-nums}
.seek input,.sl input{-webkit-appearance:none;appearance:none;width:100%;height:5px;border-radius:3px;outline:0;background:linear-gradient(90deg,#fff var(--p),rgba(255,255,255,.22) var(--p))}
.seek input::-webkit-slider-thumb,.sl input::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#fff}
.seek input::-moz-range-thumb,.sl input::-moz-range-thumb{width:16px;height:16px;border:0;border-radius:50%;background:#fff}
.sl input{background:linear-gradient(90deg,var(--g) var(--p),rgba(255,255,255,.2) var(--p))}
.ctl{display:flex;align-items:center;justify-content:space-between;margin:14px 0 18px}.ctl .ib{color:#fff}.ctl .ib.g{color:var(--g)}
.btns{display:flex;gap:10px}
.dlbig{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;height:50px;border-radius:999px;background:var(--g);color:#000;font-weight:800;font-size:14.5px}.dlbig:disabled{opacity:.7}
.fxb{display:flex;align-items:center;gap:8px;padding:0 20px;height:50px;border-radius:999px;background:rgba(255,255,255,.1);font-weight:800;font-size:14px}.fxb.on{background:#fff;color:#000}
.fx{margin-top:14px;padding:16px;border-radius:18px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);animation:pop2 .25s}
@keyframes pop2{from{opacity:0;transform:translateY(8px)}}
.fx p{margin:0 0 12px;font-size:13px;color:#cbd5e1;line-height:1.5}
.pre{display:flex;gap:7px;overflow-x:auto;padding-bottom:10px;scrollbar-width:none}.pre::-webkit-scrollbar{display:none}
.pre button{flex:none;padding:7px 14px;border-radius:999px;background:rgba(255,255,255,.1);font-size:12.5px;font-weight:700}.pre .on{background:var(--g);color:#000}
.sl{display:block;margin:12px 0}.sl span{display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:8px}.sl em{font-style:normal;color:var(--g)}
.rst{display:block;margin:6px auto 0;padding:7px 18px;border-radius:999px;background:rgba(255,255,255,.1);font-size:12px;font-weight:700}
.q{margin-top:26px}.q h3{margin:0 0 8px;font-size:15px}
.qi{display:flex;align-items:center;gap:12px;width:100%;padding:7px;border-radius:12px}.qi:active,.qi:hover{background:var(--bg)}
.qth{position:relative;flex:none;width:100px;aspect-ratio:16/9;border-radius:8px;overflow:hidden}.dur{font-size:12px;color:var(--tx2)}
/* premium lock modal */
.pm-ov{position:fixed;inset:0;z-index:10020;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(2,6,23,.78);backdrop-filter:blur(10px);animation:pop2 .2s}
.pm-card{width:100%;max-width:360px;padding:24px 20px 18px;border-radius:24px;text-align:center;background:linear-gradient(180deg,#182238,#0d1323);border:1px solid rgba(251,191,36,.35);box-shadow:0 30px 70px rgba(0,0,0,.85)}
.pm-ico{width:56px;height:56px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;background:rgba(245,158,11,.18);color:#fbbf24;border:1px solid rgba(251,191,36,.4)}
.pm-card h3{margin:0 0 8px;font-size:19px;font-weight:800;color:#fff}
.pm-card p{margin:0 0 18px;font-size:13.5px;line-height:1.55;color:#cbd5e1}
.pm-btn{width:100%;height:46px;border-radius:999px;background:linear-gradient(135deg,#f59e0b,#fbbf24);color:#1a0f00;font-weight:800;font-size:14.5px;margin-bottom:8px}
.pm-close{width:100%;height:38px;border-radius:999px;background:rgba(255,255,255,.07);color:#cbd5e1;font-weight:700;font-size:13px}
@media (prefers-reduced-motion:reduce){.np,.eqb u,.sp,.viz.css u,.vc.on .im,.art.on .im,.vc.on .th::after{animation:none!important}}
`
