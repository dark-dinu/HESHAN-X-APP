'use client'
import { useCallback, useEffect, useMemo, useState, type FormEvent, type MouseEvent } from 'react'

type Tab = 'home' | 'tv' | 'saved'
type Lang = 'en' | 'si' | 'ar'
type UserInfo = { plan?: 'normal' | 'premium'; isOwner?: boolean; email?: string; name?: string }

type MovieCard = {
  title: string
  link: string
  image: string
  year?: string
  rating?: string
  quality?: string
  type: 'movie' | 'tv'
  source: string
}

type DownloadLink = {
  label: string
  quality: string
  size: string
  url: string
  server?: string
  isSub?: boolean
  isStream?: boolean
}

type Episode = { season: string; episode: string; title: string; url: string }
type Season = { season: string; name: string; episodes: Episode[] }

type MovieDetail = {
  source: string
  title: string
  image: string
  story: string
  year: string
  rating: string
  quality: string
  duration: string
  language: string
  genres: string[]
  trailer: string
  downloads: DownloadLink[]
  seasons: Season[]
}

const LS_SAVED = 'heshan_saved_movies_v1'

const I18N: Record<Lang, { lockTitle: string; lockMsg: string; unlockBtn: string; close: string; back: string }> = {
  en: {
    lockTitle: 'Premium Feature',
    lockMsg: 'Normal users can browse movies, watch trailers & save favorites for free. Unlock Premium to download HD movies & episodes.',
    unlockBtn: 'Unlock Premium',
    close: 'Close',
    back: 'Back',
  },
  si: {
    lockTitle: 'Premium විශේෂාංගයකි',
    lockMsg: 'සාමාන්‍ය (Normal) පරිශීලකයින්ට Movies බලන්න, Trailers බලන්න සහ Save කරගන්න නොමිලේ පුළුවන්. HD Download කරන්න Premium Unlock කරගන්න.',
    unlockBtn: 'Premium Unlock කරන්න',
    close: 'වසන්න',
    back: 'ආපසු',
  },
  ar: {
    lockTitle: 'ميزة بريميوم',
    lockMsg: 'يمكن للمستخدمين العاديين تصفح الأفلام ومشاهدة الإعلانات وحفظ المفضلة مجانًا. قم بالترقية إلى بريميوم للتنزيل.',
    unlockBtn: 'ترقية إلى بريميوم',
    close: 'إغلاق',
    back: 'رجوع',
  },
}

const detectLang = (): Lang => {
  try {
    const saved = (localStorage.getItem('heshan_lang') || localStorage.getItem('lang') || localStorage.getItem('locale') || '').toLowerCase()
    const htmlLang = (document.documentElement.lang || '').toLowerCase()
    const v = saved || htmlLang
    if (v.startsWith('si')) return 'si'
    if (v.startsWith('ar')) return 'ar'
  } catch {}
  return 'en'
}

const ytEmbed = (url: string) => {
  const m = url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)
  return m ? `https://www.youtube.com/embed/${m[1]}?rel=0` : ''
}

const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || '') as T } catch { return d } }
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }

export default function MoviesHubPage() {
  const [lang, setLang] = useState<Lang>('en')
  const [user, setUser] = useState<UserInfo | null>(null)
  const [premiumModal, setPremiumModal] = useState(false)

  const [tab, setTab] = useState<Tab>('home')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [shelves, setShelves] = useState<{ latest: MovieCard[]; english: MovieCard[]; tamil: MovieCard[]; sinhala: MovieCard[] } | null>(null)
  const [results, setResults] = useState<MovieCard[] | null>(null)
  const [saved, setSaved] = useState<MovieCard[]>([])

  const [selected, setSelected] = useState<MovieCard | null>(null)
  const [detail, setDetail] = useState<MovieDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [activeEp, setActiveEp] = useState('')
  const [epLinks, setEpLinks] = useState<DownloadLink[]>([])
  const [epLoading, setEpLoading] = useState(false)
  const [streamUrl, setStreamUrl] = useState('')

  const t = I18N[lang]
  const isPremium = Boolean(user?.isOwner || user?.plan === 'premium')
  const savedSet = useMemo(() => new Set(saved.map((x) => x.link)), [saved])

  useEffect(() => {
    setLang(detectLang())
    setSaved(read(LS_SAVED, []))

    fetch('/api/auth', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.user) setUser(d.user) })
      .catch(() => {})

    fetch('/api/movies?action=home', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => { if (d?.shelves) setShelves(d.shelves) })
      .catch(() => setShelves({ latest: [], english: [], tamil: [], sinhala: [] }))
  }, [])

  const toggleSave = useCallback((e: MouseEvent, item: MovieCard) => {
    e.stopPropagation()
    setSaved((prev) => {
      const next = prev.some((x) => x.link === item.link)
        ? prev.filter((x) => x.link !== item.link)
        : [item, ...prev]
      write(LS_SAVED, next)
      return next
    })
  }, [])

  const onDownload = useCallback((e: MouseEvent, dl: DownloadLink) => {
    if (dl.isStream) {
      e.preventDefault()
      setStreamUrl(dl.url)
      return
    }
    if (!dl.isSub && !isPremium) {
      e.preventDefault()
      setLang(detectLang())
      setPremiumModal(true)
    }
  }, [isPremium])

  const doSearch = async (e?: FormEvent, customQ?: string, forceTab?: Tab) => {
    e?.preventDefault()
    const q = (customQ ?? query).trim()
    if (!q) return
    const activeTab = forceTab || tab
    setLoading(true)
    setError('')
    setResults(null)
    if (activeTab === 'saved') setTab('home')

    try {
      const action = activeTab === 'tv' ? 'tv-search' : 'search'
      const r = await fetch(`/api/movies?action=${action}&q=${encodeURIComponent(q)}`, { cache: 'no-store' })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Search failed')
      setResults(Array.isArray(d.results) ? d.results : [])
      if (!d.results?.length) setError('No matching titles found. Try another keyword.')
    } catch (er: any) {
      setError(er?.message || 'Unable to search right now.')
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  const openDetails = async (item: MovieCard) => {
    setSelected(item)
    setDetail(null)
    setStreamUrl('')
    setActiveEp('')
    setEpLinks([])
    setDetailLoading(true)

    try {
      const r = await fetch(
        `/api/movies?action=details&source=${encodeURIComponent(item.source)}&q=${encodeURIComponent(item.link)}`,
        { cache: 'no-store' }
      )
      const d = await r.json()
      if (r.ok && d?.data) setDetail(d.data)
    } catch {}
    finally { setDetailLoading(false) }
  }

  const loadEpLinks = async (ep: Episode, source: string) => {
    const key = `${ep.season}-${ep.episode}`
    setActiveEp(key)
    setEpLinks([])
    setEpLoading(true)
    try {
      const r = await fetch(
        `/api/movies?action=tv-dl&source=${encodeURIComponent(source)}&q=${encodeURIComponent(ep.url)}&season=${encodeURIComponent(ep.season)}&episode=${encodeURIComponent(ep.episode)}`,
        { cache: 'no-store' }
      )
      const d = await r.json()
      if (r.ok && Array.isArray(d.links)) setEpLinks(d.links)
    } catch {}
    finally { setEpLoading(false) }
  }

  const renderCard = (item: MovieCard) => {
    const isSaved = savedSet.has(item.link)
    return (
      <div key={item.link} className="mc" onClick={() => openDetails(item)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && openDetails(item)}>
        <div className="mc-img">
          {item.image ? <img src={item.image} alt={item.title} loading="lazy" decoding="async" /> : <div className="mc-no">NO POSTER</div>}
          <span className="mc-q">{item.quality || (item.type === 'tv' ? 'TV' : 'HD')}</span>
          {item.rating && <span className="mc-r">★ {item.rating}</span>}
          <button type="button" className={`mc-h${isSaved ? ' on' : ''}`} onClick={(e) => toggleSave(e, item)} aria-label="Save">
            <svg width="15" height="15" viewBox="0 0 24 24" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.3">
              <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11Z" />
            </svg>
          </button>
        </div>
        <div className="mc-b">
          <h3>{item.title}</h3>
          <small>{item.year || item.source.toUpperCase()}</small>
        </div>
      </div>
    )
  }

  const renderShelf = (title: string, items?: MovieCard[]) => (
    <section className="mv-sec">
      <h2>{title}</h2>
      {items ? (
        items.length ? <div className="mv-row">{items.map(renderCard)}</div> : <p className="mv-empty">No items yet.</p>
      ) : (
        <div className="mv-row">{[1, 2, 3, 4].map((n) => <div key={n} className="mc-sk" />)}</div>
      )}
    </section>
  )

  return (
    <main className="mv-root">
      <style>{CSS}</style>
      <div className="mv-wrap">
        <header className="mv-top">
          <div className="mv-badge">
            <span className="mv-dot" />
            <span>HESHAN OFC STUDIO</span>
            <i className="mv-sep" />
            <span className="mv-hi">SINHALA SUB</span>
          </div>
          <h1>Movies &amp; <span>TV Hub</span></h1>
          <p>Watch trailers • Save favorites • Download HD with Premium</p>

          <form className="mv-search" onSubmit={(e) => doSearch(e)}>
            <svg className="mv-sico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tab === 'tv' ? 'Search TV series (e.g. Squid Game)...' : 'Search Sinhala, English, Tamil movies...'}
              enterKeyHint="search"
            />
            {query && <button type="button" className="mv-clear" onClick={() => { setQuery(''); setResults(null); setError('') }}>✕</button>}
            <button type="submit" className="mv-go" disabled={loading || !query.trim()}>{loading ? '...' : 'Search'}</button>
          </form>

          <nav className="mv-tabs">
            <button type="button" className={tab === 'home' ? 'on' : ''} onClick={() => { setTab('home'); setResults(null); setError('') }}>Home</button>
            <button type="button" className={tab === 'tv' ? 'on' : ''} onClick={() => { setTab('tv'); setResults(null); setError('') }}>TV Shows</button>
            <button type="button" className={tab === 'saved' ? 'on' : ''} onClick={() => { setTab('saved'); setResults(null); setError('') }}>
              ♥ Saved {saved.length > 0 && <em>{saved.length}</em>}
            </button>
          </nav>
        </header>

        {error && <div className="mv-err">{error}</div>}

        {loading && (
          <div className="mv-grid">{[1, 2, 3, 4, 5, 6].map((n) => <div key={n} className="mc-sk grid" />)}</div>
        )}

        {!loading && results && (
          <section className="mv-sec">
            <h2>Results for “{query}”</h2>
            <div className="mv-grid">{results.map(renderCard)}</div>
          </section>
        )}

        {!loading && !results && tab === 'saved' && (
          <section className="mv-sec">
            <h2>Saved Watchlist</h2>
            {saved.length ? <div className="mv-grid">{saved.map(renderCard)}</div> : <p className="mv-empty">Tap ♥ on any movie or TV show to save it here.</p>}
          </section>
        )}

        {!loading && !results && tab !== 'saved' && (
          <>
            {renderShelf('Latest Sinhala Sub', shelves?.latest)}
            {renderShelf('English Movies', shelves?.english)}
            {renderShelf('Tamil Movies', shelves?.tamil)}
            {renderShelf('Sinhala Movies', shelves?.sinhala)}
          </>
        )}
      </div>

      {/* Full-Screen Details / Watch Modal */}
      {selected && (
        <div className="mv-ov" role="dialog" aria-label={selected.title}>
          <div className="mv-ov-in">
            <div className="mv-ov-top">
              <button type="button" className="mv-back" onClick={() => { setSelected(null); setDetail(null); setStreamUrl('') }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="m15 18-6-6 6-6" /></svg>
                <span>{t.back}</span>
              </button>
              <span className="mv-ov-lbl">{selected.source.toUpperCase()}</span>
              <button type="button" className={`mc-h static${savedSet.has(selected.link) ? ' on' : ''}`} onClick={(e) => toggleSave(e, selected)} aria-label="Save">
                <svg width="17" height="17" viewBox="0 0 24 24" fill={savedSet.has(selected.link) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.3">
                  <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11Z" />
                </svg>
              </button>
            </div>

            <div className="mv-detail">
              {detailLoading ? (
                <div className="mv-dload"><span className="mv-spin" /><span>Loading details &amp; links...</span></div>
              ) : detail ? (
                <>
                  {/* Built-in Trailer / Stream Player */}
                  {streamUrl ? (
                    <div className="mv-player"><iframe src={streamUrl} allowFullScreen title="Watch" /></div>
                  ) : detail.trailer && ytEmbed(detail.trailer) ? (
                    <div className="mv-player"><iframe src={ytEmbed(detail.trailer)} allowFullScreen title="Trailer" /></div>
                  ) : null}

                  <div className="mv-dtop">
                    {detail.image && <img src={detail.image} alt={detail.title} />}
                    <div>
                      <h2>{detail.title}</h2>
                      <div className="mv-badges">
                        {detail.year && <span>{detail.year}</span>}
                        {detail.rating && <span className="gold">★ {detail.rating}</span>}
                        {detail.duration && <span>{detail.duration}</span>}
                        {detail.language && <span className="red">{detail.language}</span>}
                      </div>
                      {detail.story && <p>{detail.story.slice(0, 360)}{detail.story.length > 360 ? '…' : ''}</p>}
                    </div>
                  </div>

                  {detail.downloads.length > 0 && (
                    <div className="mv-dlbox">
                      <h3>Downloads &amp; Subtitles</h3>
                      <div className="mv-dllist">
                        {detail.downloads.map((dl, i) => (
                          <a
                            key={i}
                            href={dl.isSub || dl.isStream || isPremium ? dl.url : '#'}
                            target={dl.isStream ? undefined : isPremium || dl.isSub ? '_blank' : undefined}
                            rel="noopener noreferrer"
                            className={`mv-dlbtn${!dl.isSub && !dl.isStream && !isPremium ? ' locked' : ''}`}
                            onClick={(e) => onDownload(e, dl)}
                          >
                            <div>
                              <strong>{dl.label}</strong>
                              <small>{dl.server || 'Direct'}{dl.size ? ` • ${dl.size}` : ''}</small>
                            </div>
                            <span className="tag">
                              {dl.isStream ? '▶ Watch' : dl.isSub ? 'Sub ↓' : isPremium ? 'Download ↓' : '🔒 Premium'}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {detail.seasons.length > 0 && (
                    <div className="mv-seasons">
                      {detail.seasons.map((s) => (
                        <div key={s.season} className="mv-sblk">
                          <h3>{s.name}</h3>
                          <div className="mv-eps">
                            {s.episodes.map((ep) => {
                              const k = `${ep.season}-${ep.episode}`
                              const isOpen = activeEp === k
                              return (
                                <div key={k} className="mv-ep">
                                  <button type="button" className={isOpen ? 'on' : ''} onClick={() => loadEpLinks(ep, detail.source)}>
                                    <span>E{ep.episode} • {ep.title}</span>
                                    <em>{isOpen && epLoading ? 'Loading…' : 'Links ↓'}</em>
                                  </button>
                                  {isOpen && !epLoading && (
                                    <div className="mv-eplinks">
                                      {epLinks.length ? epLinks.map((lnk, idx) => (
                                        <a
                                          key={idx}
                                          href={lnk.isSub || isPremium ? lnk.url : '#'}
                                          target={isPremium || lnk.isSub ? '_blank' : undefined}
                                          rel="noopener noreferrer"
                                          className={`mv-dlbtn sm${!lnk.isSub && !isPremium ? ' locked' : ''}`}
                                          onClick={(e) => onDownload(e, lnk)}
                                        >
                                          <div><strong>{lnk.label}</strong><small>{lnk.server}</small></div>
                                          <span className="tag">{lnk.isSub ? 'Sub ↓' : isPremium ? 'DL ↓' : '🔒'}</span>
                                        </a>
                                      )) : <small className="mv-empty">No links available for this episode.</small>}
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : <p className="mv-empty">Could not load movie details.</p>}
            </div>
          </div>
        </div>
      )}

      {/* Multi-language Premium Lock Modal */}
      {premiumModal && (
        <div className="pm-ov" role="dialog" aria-modal="true" dir={lang === 'ar' ? 'rtl' : 'ltr'} onClick={() => setPremiumModal(false)}>
          <div className="pm-card" onClick={(e) => e.stopPropagation()}>
            <div className="pm-ico">🔒</div>
            <h3>{t.lockTitle}</h3>
            <p>{t.lockMsg}</p>
            <button type="button" className="pm-btn" onClick={() => setPremiumModal(false)}>{t.unlockBtn}</button>
            <button type="button" className="pm-close" onClick={() => setPremiumModal(false)}>{t.close}</button>
          </div>
        </div>
      )}
    </main>
  )
}

const CSS = `
.mv-root{min-height:100vh;padding:12px 14px 100px;color:#f8fafc;
  background:radial-gradient(circle at 50% 0%,rgba(220,38,38,.18),transparent 45%),#05070d;
  font-family:Inter,system-ui,-apple-system,sans-serif}
.mv-wrap{max-width:1060px;margin:0 auto}
.mv-top{padding:18px 16px 16px;border-radius:24px;background:linear-gradient(180deg,rgba(26,18,24,.78),rgba(10,12,20,.72));
  border:1px solid rgba(255,255,255,.08);box-shadow:0 20px 50px -20px rgba(0,0,0,.78);backdrop-filter:blur(16px)}
.mv-badge{display:inline-flex;align-items:center;gap:8px;padding:5px 12px;border-radius:999px;margin-bottom:10px;
  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);font-size:10px;font-weight:800;letter-spacing:.08em;color:#cbd5e1}
.mv-dot{width:6px;height:6px;border-radius:50%;background:#ef4444;box-shadow:0 0 8px #ef4444}
.mv-sep{width:3px;height:3px;border-radius:50%;background:#64748b}.mv-hi{color:#fca5a5}
.mv-top h1{margin:0 0 4px;font-size:29px;font-weight:900;letter-spacing:-.025em}
.mv-top h1 span{background:linear-gradient(95deg,#ef4444,#f97316);-webkit-background-clip:text;background-clip:text;color:transparent}
.mv-top p{margin:0 0 14px;font-size:13px;color:#94a3b8}
.mv-search{display:flex;align-items:center;gap:8px;padding:0 6px 0 14px;height:50px;border-radius:16px;background:rgba(4,7,15,.9);border:1px solid rgba(255,255,255,.13)}
.mv-search:focus-within{border-color:rgba(239,68,68,.65);box-shadow:0 0 0 3px rgba(239,68,68,.15)}
.mv-sico{color:#64748b;flex:none}.mv-search input{flex:1;min-width:0;height:100%;border:0;background:none;color:#fff;font-size:14px;outline:0}
.mv-clear{width:28px;height:28px;border-radius:8px;border:0;background:rgba(255,255,255,.08);color:#cbd5e1;font-size:12px;cursor:pointer}
.mv-go{height:38px;padding:0 16px;border:0;border-radius:11px;background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;font:700 13px inherit;cursor:pointer}
.mv-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:12px;padding:4px;border-radius:14px;background:rgba(4,7,15,.72);border:1px solid rgba(255,255,255,.08)}
.mv-tabs button{height:38px;border:0;border-radius:10px;background:none;color:#94a3b8;font:700 13px inherit;cursor:pointer}
.mv-tabs button.on{background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff}
.mv-tabs em{font-style:normal;margin-left:4px;padding:1px 6px;border-radius:999px;background:rgba(255,255,255,.2);font-size:11px}
.mv-err{margin-top:12px;padding:10px 14px;border-radius:12px;font-size:12.5px;background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.35);color:#fecaca}
.mv-sec{margin-top:22px}.mv-sec h2{margin:0 0 12px;font-size:18px;font-weight:800}.mv-empty{font-size:13px;color:#94a3b8}
.mv-row{display:flex;gap:12px;overflow-x:auto;padding-bottom:8px;scrollbar-width:none}.mv-row::-webkit-scrollbar{display:none}
.mv-row .mc{flex:0 0 140px}
.mv-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
@media(min-width:560px){.mv-grid{grid-template-columns:repeat(4,1fr)}}
.mc{border-radius:15px;overflow:hidden;background:rgba(15,23,42,.85);border:1px solid rgba(255,255,255,.08);cursor:pointer;transition:transform .2s,border-color .2s}
.mc:hover{transform:translateY(-3px);border-color:rgba(239,68,68,.45)}
.mc-img{position:relative;aspect-ratio:2/3;background:#0f172a}
.mc-img img{width:100%;height:100%;object-fit:cover;display:block}
.mc-no{height:100%;display:grid;place-items:center;font-size:10px;color:#64748b;font-weight:700}
.mc-q{position:absolute;top:7px;left:7px;padding:2px 6px;border-radius:6px;background:rgba(239,68,68,.9);color:#fff;font-size:9px;font-weight:800}
.mc-r{position:absolute;bottom:7px;right:7px;padding:2px 6px;border-radius:6px;background:rgba(2,6,23,.85);color:#facc15;font-size:10px;font-weight:800}
.mc-h{position:absolute;top:7px;right:7px;width:28px;height:28px;border-radius:50%;border:0;display:grid;place-items:center;background:rgba(2,6,23,.72);color:#cbd5e1;cursor:pointer}
.mc-h.on{color:#ff4d6d;background:rgba(255,77,109,.18)}
.mc-h.static{position:static;width:36px;height:36px;background:rgba(255,255,255,.1)}
.mc-b{padding:9px}.mc-b h3{margin:0;font-size:12px;font-weight:700;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mc-b small{display:block;margin-top:3px;font-size:10.5px;color:#94a3b8}
.mc-sk{flex:0 0 140px;height:240px;border-radius:15px;background:linear-gradient(90deg,rgba(255,255,255,.04),rgba(239,68,68,.1),rgba(255,255,255,.04));background-size:200% 100%;animation:sh 1.3s infinite}
.mc-sk.grid{width:100%}
@keyframes sh{0%{background-position:200% 0}100%{background-position:-200% 0}}
/* Full-screen detail modal below navbar */
.mv-ov{position:fixed;inset:0;z-index:9999;overflow-y:auto;background:rgba(5,7,13,.98);backdrop-filter:blur(12px)}
.mv-ov-in{max-width:720px;margin:0 auto;padding:calc(78px + env(safe-area-inset-top)) 14px 40px}
.mv-ov-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.mv-back{display:inline-flex;align-items:center;gap:4px;padding:7px 14px 7px 8px;border-radius:999px;border:0;background:rgba(255,255,255,.14);color:#fff;font:700 13.5px inherit;cursor:pointer}
.mv-ov-lbl{font-size:11px;letter-spacing:.14em;color:#cbd5e1;font-weight:800}
.mv-detail{padding:16px;border-radius:22px;background:rgba(13,18,32,.95);border:1px solid rgba(255,255,255,.09)}
.mv-dload{display:flex;align-items:center;justify-content:center;gap:10px;padding:34px 10px;color:#94a3b8;font-size:13px}
.mv-spin{width:18px;height:18px;border-radius:50%;border:2.5px solid rgba(255,255,255,.2);border-top-color:#ef4444;animation:rot .7s linear infinite}
@keyframes rot{to{transform:rotate(360deg)}}
.mv-player{position:relative;aspect-ratio:16/9;border-radius:16px;overflow:hidden;margin-bottom:14px;background:#000}
.mv-player iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.mv-dtop{display:flex;gap:14px;align-items:flex-start}
.mv-dtop img{width:102px;border-radius:14px;object-fit:cover;flex:none}
.mv-dtop h2{margin:0 0 6px;font-size:17px;font-weight:800;line-height:1.3}
.mv-badges{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.mv-badges span{font-size:10.5px;font-weight:700;padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.08);color:#cbd5e1}
.mv-badges .gold{color:#facc15;background:rgba(250,204,21,.15)}.mv-badges .red{color:#fca5a5;background:rgba(239,68,68,.18)}
.mv-dtop p{margin:0;font-size:12.5px;line-height:1.5;color:#94a3b8}
.mv-dlbox{margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,.08)}
.mv-dlbox h3,.mv-sblk h3{margin:0 0 10px;font-size:14px;font-weight:800}
.mv-dllist{display:flex;flex-direction:column;gap:8px}
.mv-dlbtn{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;border-radius:13px;text-decoration:none;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);color:#fff}
.mv-dlbtn.locked{border-color:rgba(245,158,11,.35);background:rgba(245,158,11,.08)}
.mv-dlbtn strong{display:block;font-size:13px}.mv-dlbtn small{font-size:11px;color:#94a3b8}
.mv-dlbtn .tag{padding:6px 11px;border-radius:9px;background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;font-size:11.5px;font-weight:700;white-space:nowrap}
.mv-dlbtn.locked .tag{background:rgba(245,158,11,.2);color:#fbbf24}
.mv-dlbtn.sm{padding:8px 11px}
.mv-seasons{margin-top:16px;display:flex;flex-direction:column;gap:12px}
.mv-eps{display:flex;flex-direction:column;gap:7px}
.mv-ep{border-radius:12px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);overflow:hidden}
.mv-ep button{width:100%;display:flex;align-items:center;justify-content:space-between;padding:11px 13px;border:0;background:none;color:#f8fafc;font:600 12.5px inherit;cursor:pointer;text-align:left}
.mv-ep button.on{background:rgba(239,68,68,.14)}.mv-ep em{font-style:normal;font-size:11px;font-weight:700;color:#f87171}
.mv-eplinks{padding:8px 10px 10px;display:flex;flex-direction:column;gap:6px;background:rgba(0,0,0,.25)}
/* Premium lock modal */
.pm-ov{position:fixed;inset:0;z-index:10020;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(2,6,23,.78);backdrop-filter:blur(10px)}
.pm-card{width:100%;max-width:360px;padding:24px 20px 18px;border-radius:24px;text-align:center;background:linear-gradient(180deg,#182238,#0d1323);border:1px solid rgba(251,191,36,.35);box-shadow:0 30px 70px rgba(0,0,0,.85)}
.pm-ico{width:56px;height:56px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;background:rgba(245,158,11,.18);font-size:24px;border:1px solid rgba(251,191,36,.4)}
.pm-card h3{margin:0 0 8px;font-size:19px;font-weight:800}.pm-card p{margin:0 0 18px;font-size:13.5px;line-height:1.55;color:#cbd5e1}
.pm-btn{width:100%;height:46px;border:0;border-radius:999px;background:linear-gradient(135deg,#f59e0b,#fbbf24);color:#1a0f00;font-weight:800;font-size:14.5px;margin-bottom:8px;cursor:pointer}
.pm-close{width:100%;height:38px;border:0;border-radius:999px;background:rgba(255,255,255,.07);color:#cbd5e1;font-weight:700;font-size:13px;cursor:pointer}
`
