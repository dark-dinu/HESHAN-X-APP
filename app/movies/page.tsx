'use client'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react'

type Tab = 'home' | 'tv' | 'cartoons' | 'saved'
type Lang = 'en' | 'si' | 'ar'
type UserInfo = { plan?: 'normal' | 'premium'; isOwner?: boolean; email?: string; name?: string }

type MovieCard = {
  title: string
  link: string
  image: string
  year?: string
  rating?: string
  quality?: string
  type: 'movie' | 'tv' | 'cartoon'
  source: string
}

type DownloadLink = {
  label: string
  quality: string
  size: string
  url: string
  directUrl?: string
  server?: string
  isSub?: boolean
  isStream?: boolean
  isEmbed?: boolean
}

type Episode = {
  season: string
  episode: string
  episodeIndex?: number
  title: string
  url: string
  directUrl?: string
  streamUrl?: string
  size?: string
  quality?: string
}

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
    lockMsg: 'Normal users can stream movies, cartoons & save favorites for free. Unlock Premium to download HD files directly.',
    unlockBtn: 'Unlock Premium',
    close: 'Close',
    back: 'Back',
  },
  si: {
    lockTitle: 'Premium විශේෂාංගයකි',
    lockMsg: 'සාමාන්‍ය (Normal) පරිශීලකයින්ට Movies, Cartoons සයිට් එකේම බලන්න සහ Save කරගන්න නොමිලේ පුළුවන්. කෙලින්ම file එක Download කරන්න Premium Unlock කරගන්න.',
    unlockBtn: 'Premium Unlock කරන්න',
    close: 'වසන්න',
    back: 'ආපසු',
  },
  ar: {
    lockTitle: 'ميزة بريميوم',
    lockMsg: 'يمكن للمستخدمين العاديين مشاهدة الأفلام والكرتون وحفظ المفضلة مجانًا. قم بالترقية إلى بريميوم لتنزيل الملفات مباشرة.',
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

const isVideoFile = (url: string) =>
  url.includes('action=stream') ||
  url.includes('download/proxy') ||
  /\.(mp4|mkv|webm)(\?|$)|workers\.dev\/s\/|pixeldrain\.com\/api\/file\/|xstreamx\.films365\.org/i.test(url)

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

  const [shelves, setShelves] = useState<{
    latest: MovieCard[]
    cartoons: MovieCard[]
    sinhala: MovieCard[]
    tamil: MovieCard[]
    english: MovieCard[]
    trending: MovieCard[]
  } | null>(null)
  const [cartoonsList, setCartoonsList] = useState<MovieCard[] | null>(null)
  const [results, setResults] = useState<MovieCard[] | null>(null)
  const [saved, setSaved] = useState<MovieCard[]>([])

  const [selected, setSelected] = useState<MovieCard | null>(null)
  const [detail, setDetail] = useState<MovieDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [activeEp, setActiveEp] = useState('')
  const [epLinks, setEpLinks] = useState<DownloadLink[]>([])
  const [epLoading, setEpLoading] = useState(false)
  const [playerUrl, setPlayerUrl] = useState('')
  const [playerIsEmbed, setPlayerIsEmbed] = useState(false)
  const [playerMode, setPlayerMode] = useState<'trailer' | 'movie'>('trailer')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [videoFit, setVideoFit] = useState<'contain' | 'cover'>('cover')

  const playerBoxRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  const t = I18N[lang]
  const isPremium = Boolean(user?.isOwner || user?.plan === 'premium')
  const savedSet = useMemo(() => new Set(saved.map((x) => x.link)), [saved])

  // Available stream / quality options for current movie or episode
  const streamOptions = useMemo(() => {
    const base = epLinks.length ? epLinks : detail?.downloads || []
    return base.filter((x) => x.isStream && !x.isSub)
  }, [epLinks, detail])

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
      .catch(() => setShelves({ latest: [], cartoons: [], sinhala: [], tamil: [], english: [], trending: [] }))
  }, [])

  // Track fullscreen state
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    document.addEventListener('webkitfullscreenchange', onFs)
    return () => {
      document.removeEventListener('fullscreenchange', onFs)
      document.removeEventListener('webkitfullscreenchange', onFs)
    }
  }, [])

  const toggleFullscreen = useCallback(async () => {
    const el = playerBoxRef.current as any
    const vid = videoRef.current as any
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.()
      } else if (el?.requestFullscreen) {
        await el.requestFullscreen()
      } else if (el?.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen()
      } else if (vid?.webkitEnterFullscreen) {
        // iPhone / Safari fallback
        vid.webkitEnterFullscreen()
      }
    } catch {
      if (vid?.webkitEnterFullscreen) vid.webkitEnterFullscreen()
    }
  }, [])

  const openCartoonsTab = () => {
    setTab('cartoons')
    setResults(null)
    setError('')
    if (!cartoonsList) {
      fetch('/api/movies?action=cartoons&page=1', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => setCartoonsList(Array.isArray(d.results) ? d.results : []))
        .catch(() => setCartoonsList([]))
    }
  }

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
    if (!dl.isSub && !isPremium) {
      e.preventDefault()
      setLang(detectLang())
      setPremiumModal(true)
    }
  }, [isPremium])

  const watchInSite = useCallback((url: string, embed = false) => {
    const curTime = videoRef.current?.currentTime || 0
    setPlayerUrl(url)
    setPlayerIsEmbed(embed)
    setPlayerMode('movie')
    if (!embed && curTime > 1) {
      setTimeout(() => {
        if (videoRef.current && videoRef.current.readyState >= 1) {
          videoRef.current.currentTime = curTime
        }
      }, 600)
    }
  }, [])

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
      const action =
        activeTab === 'tv'
          ? 'tv-search'
          : activeTab === 'cartoons'
          ? 'cartoon-search'
          : 'search'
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
    setPlayerUrl('')
    setPlayerIsEmbed(false)
    setPlayerMode('trailer')
    setActiveEp('')
    setEpLinks([])
    setDetailLoading(true)

    try {
      const r = await fetch(
        `/api/movies?action=details&source=${encodeURIComponent(item.source)}&q=${encodeURIComponent(item.link)}`,
        { cache: 'no-store' }
      )
      const d = await r.json()
      if (r.ok && d?.data) {
        setDetail(d.data)
        const firstStream = (d.data.downloads || []).find((x: DownloadLink) => x.isStream)
        if (firstStream) {
          setPlayerUrl(firstStream.url)
          setPlayerIsEmbed(Boolean(firstStream.isEmbed))
          setPlayerMode('movie')
        }
      }
    } catch {}
    finally { setDetailLoading(false) }
  }

  const loadEpLinks = async (ep: Episode, source: string) => {
    const key = `${ep.season}-${ep.episode}`
    setActiveEp(key)
    setEpLinks([])
    if (ep.streamUrl) {
      setEpLinks([
        {
          label: `${ep.title} (${ep.quality || 'MKV'})`,
          quality: ep.quality || 'MKV',
          size: ep.size || '',
          url: ep.streamUrl,
          directUrl: ep.directUrl || ep.streamUrl,
          server: 'Direct',
          isStream: true,
        },
      ])
      watchInSite(ep.streamUrl, false)
      return
    }
    setEpLoading(true)
    try {
      const r = await fetch(
        `/api/movies?action=tv-dl&source=${encodeURIComponent(source)}&q=${encodeURIComponent(ep.url)}&season=${encodeURIComponent(ep.season)}&episode=${encodeURIComponent(ep.episode)}&episode_index=${encodeURIComponent(String(ep.episodeIndex ?? 0))}`,
        { cache: 'no-store' }
      )
      const d = await r.json()
      if (r.ok && Array.isArray(d.links)) {
        setEpLinks(d.links)
        if (d.links[0]?.isStream) {
          watchInSite(d.links[0].url, Boolean(d.links[0].isEmbed))
        }
      }
    } catch {}
    finally { setEpLoading(false) }
  }

  const renderCard = (item: MovieCard) => {
    const isSaved = savedSet.has(item.link)
    return (
      <div key={item.link} className="mc" onClick={() => openDetails(item)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && openDetails(item)}>
        <div className="mc-img">
          {item.image ? <img src={item.image} alt={item.title} loading="lazy" decoding="async" /> : <div className="mc-no">NO POSTER</div>}
          <span className="mc-q">{item.quality || (item.type === 'cartoon' ? 'DUB' : item.type === 'tv' ? 'TV' : 'HD')}</span>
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

  const renderGridShelf = (title: string, items?: MovieCard[]) => (
    <section className="mv-sec">
      <h2>{title}</h2>
      {items ? (
        items.length ? <div className="mv-grid">{items.map(renderCard)}</div> : <p className="mv-empty">No items yet.</p>
      ) : (
        <div className="mv-grid">{[1, 2, 3, 4].map((n) => <div key={n} className="mc-sk grid" />)}</div>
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
            <span className="mv-hi">MOVIES • TV • CARTOONS</span>
          </div>
          <h1>Movies, TV &amp; <span>Cartoons</span></h1>
          <p>Watch full movies &amp; Sinhala dubbed cartoons • Save favorites • Direct HD downloads</p>

          <form className="mv-search" onSubmit={(e) => doSearch(e)}>
            <svg className="mv-sico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'cartoons'
                  ? 'Search cartoons (e.g. Ben 10, Frozen, Kung Fu Panda)...'
                  : tab === 'tv'
                  ? 'Search TV series (e.g. Avatar, Squid Game)...'
                  : 'Search any movie, TV series, or cartoon...'
              }
              enterKeyHint="search"
            />
            {query && <button type="button" className="mv-clear" onClick={() => { setQuery(''); setResults(null); setError('') }}>✕</button>}
            <button type="submit" className="mv-go" disabled={loading || !query.trim()}>{loading ? '...' : 'Search'}</button>
          </form>

          <nav className="mv-tabs">
            <button type="button" className={tab === 'home' ? 'on' : ''} onClick={() => { setTab('home'); setResults(null); setError('') }}>Home</button>
            <button type="button" className={tab === 'tv' ? 'on' : ''} onClick={() => { setTab('tv'); setResults(null); setError('') }}>TV Shows</button>
            <button type="button" className={tab === 'cartoons' ? 'on' : ''} onClick={openCartoonsTab}>Cartoons</button>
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
            <h2>Results for “{query}” ({results.length})</h2>
            <div className="mv-grid">{results.map(renderCard)}</div>
          </section>
        )}

        {!loading && !results && tab === 'saved' && (
          <section className="mv-sec">
            <h2>Saved Watchlist</h2>
            {saved.length ? <div className="mv-grid">{saved.map(renderCard)}</div> : <p className="mv-empty">Tap ♥ on any movie, TV show, or cartoon to save it here.</p>}
          </section>
        )}

        {!loading && !results && tab === 'cartoons' && (
          renderGridShelf('Sinhala Dubbed Cartoons & Movies', cartoonsList || undefined)
        )}

        {!loading && !results && (tab === 'home' || tab === 'tv') && (
          <>
            {renderGridShelf('Latest Sinhala Sub Movies', shelves?.latest)}
            {renderGridShelf('Sinhala Dubbed Cartoons', shelves?.cartoons)}
            {renderGridShelf('Sinhala Movies', shelves?.sinhala)}
            {renderGridShelf('Tamil Movies', shelves?.tamil)}
            {renderGridShelf('English & Hollywood', shelves?.english)}
            {renderGridShelf('Trending & Action', shelves?.trending)}
          </>
        )}
      </div>

      {/* Full-Screen Details & In-Site Player */}
      {selected && (
        <div className="mv-ov" role="dialog" aria-label={selected.title}>
          <div className="mv-ov-in">
            <div className="mv-ov-top">
              <button type="button" className="mv-back" onClick={() => { setSelected(null); setDetail(null); setPlayerUrl('') }}>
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
                <div className="mv-dload"><span className="mv-spin" /><span>Loading player &amp; download links...</span></div>
              ) : detail ? (
                <>
                  {playerMode === 'movie' && playerUrl ? (
                    <div className="mv-player-wrap">
                      <div className="mv-player" ref={playerBoxRef}>
                        {!playerIsEmbed && isVideoFile(playerUrl) ? (
                          <video
                            ref={videoRef}
                            src={playerUrl}
                            controls
                            playsInline
                            autoPlay
                            poster={detail.image}
                            style={{ objectFit: videoFit }}
                          />
                        ) : (
                          <iframe
                            src={playerUrl}
                            allow="autoplay; fullscreen; picture-in-picture"
                            allowFullScreen
                            title="Watch Full Video"
                          />
                        )}
                      </div>

                      {/* Player Toolbar: Quality Selector + Zoom/Fit + Fullscreen */}
                      <div className="mv-pbar">
                        <div className="mv-qsel">
                          <span className="mv-qlabel">Quality:</span>
                          {streamOptions.length > 0 ? (
                            <select
                              value={playerUrl}
                              onChange={(e) => {
                                const picked = streamOptions.find((x) => x.url === e.target.value)
                                if (picked) watchInSite(picked.url, Boolean(picked.isEmbed))
                              }}
                            >
                              {streamOptions.map((opt, idx) => (
                                <option key={idx} value={opt.url}>
                                  {opt.quality || 'HD'}{opt.server ? ` (${opt.server})` : ''}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="mv-qpill">{detail.quality || 'HD'}</span>
                          )}
                        </div>

                        <div className="mv-pacts">
                          {!playerIsEmbed && isVideoFile(playerUrl) && (
                            <button
                              type="button"
                              className="mv-wbtn"
                              onClick={() => setVideoFit((v) => (v === 'cover' ? 'contain' : 'cover'))}
                            >
                              {videoFit === 'cover' ? 'Fit Screen' : 'Zoom Full'}
                            </button>
                          )}

                          <button type="button" className="mv-fsbtn" onClick={toggleFullscreen}>
                            {isFullscreen ? (
                              <>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" /></svg>
                                Exit Full
                              </>
                            ) : (
                              <>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" /></svg>
                                Fullscreen
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : detail.trailer && ytEmbed(detail.trailer) ? (
                    <div className="mv-player-wrap">
                      <div className="mv-player" ref={playerBoxRef}>
                        <iframe src={ytEmbed(detail.trailer)} allow="autoplay; fullscreen" allowFullScreen title="Trailer" />
                      </div>
                    </div>
                  ) : null}

                  {detail.trailer && playerMode === 'movie' && (
                    <div className="mv-pmode">
                      <button type="button" className="on" onClick={() => setPlayerMode('movie')}>▶ Full Video</button>
                      <button type="button" onClick={() => setPlayerMode('trailer')}>Trailer</button>
                    </div>
                  )}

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
                      {detail.story && <p>{detail.story.slice(0, 380)}{detail.story.length > 380 ? '…' : ''}</p>}
                    </div>
                  </div>

                  {detail.downloads.length > 0 && (
                    <div className="mv-dlbox">
                      <h3>Watch Online &amp; Direct Downloads</h3>
                      <div className="mv-dllist">
                        {detail.downloads.map((dl, i) => (
                          <div key={i} className={`mv-dlrow${!dl.isSub && !dl.isStream && !isPremium ? ' locked' : ''}`}>
                            <div className="mv-dlmeta">
                              <strong>{dl.label}</strong>
                              <small>{dl.server || 'Direct'}{dl.size ? ` • ${dl.size}` : ''}</small>
                            </div>
                            <div className="mv-dlacts">
                              {dl.isStream && (
                                <button type="button" className="mv-wbtn" onClick={() => watchInSite(dl.url, Boolean(dl.isEmbed))}>▶ Watch</button>
                              )}
                              {!dl.isEmbed && (
                                <a
                                  href={dl.isSub || isPremium ? (dl.directUrl || dl.url) : '#'}
                                  download={dl.isSub || isPremium ? true : undefined}
                                  className="tag"
                                  onClick={(e) => onDownload(e, dl)}
                                >
                                  {dl.isSub ? 'Sub ↓' : isPremium ? 'Download ↓' : '🔒 Premium'}
                                </a>
                              )}
                            </div>
                          </div>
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
                                    <span>E{ep.episode} • {ep.title}{ep.size ? ` (${ep.size})` : ''}</span>
                                    <em>{isOpen && epLoading ? 'Loading…' : 'Watch / DL ↓'}</em>
                                  </button>
                                  {isOpen && !epLoading && (
                                    <div className="mv-eplinks">
                                      {epLinks.length ? epLinks.map((lnk, idx) => (
                                        <div key={idx} className={`mv-dlrow sm${!lnk.isSub && !isPremium ? ' locked' : ''}`}>
                                          <div className="mv-dlmeta"><strong>{lnk.label}</strong><small>{lnk.server}</small></div>
                                          <div className="mv-dlacts">
                                            {lnk.isStream && (
                                              <button type="button" className="mv-wbtn" onClick={() => watchInSite(lnk.url, Boolean(lnk.isEmbed))}>▶ Watch</button>
                                            )}
                                            <a
                                              href={lnk.isSub || isPremium ? (lnk.directUrl || lnk.url) : '#'}
                                              download={lnk.isSub || isPremium ? true : undefined}
                                              className="tag"
                                              onClick={(e) => onDownload(e, lnk)}
                                            >
                                              {lnk.isSub ? 'Sub ↓' : isPremium ? 'DL ↓' : '🔒'}
                                            </a>
                                          </div>
                                        </div>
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
              ) : <p className="mv-empty">Could not load details.</p>}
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
.mv-top h1{margin:0 0 4px;font-size:28px;font-weight:900;letter-spacing:-.025em}
.mv-top h1 span{background:linear-gradient(95deg,#ef4444,#f97316);-webkit-background-clip:text;background-clip:text;color:transparent}
.mv-top p{margin:0 0 14px;font-size:13px;color:#94a3b8}
.mv-search{display:flex;align-items:center;gap:8px;padding:0 6px 0 14px;height:50px;border-radius:16px;background:rgba(4,7,15,.9);border:1px solid rgba(255,255,255,.13)}
.mv-search:focus-within{border-color:rgba(239,68,68,.65);box-shadow:0 0 0 3px rgba(239,68,68,.15)}
.mv-sico{color:#64748b;flex:none}.mv-search input{flex:1;min-width:0;height:100%;border:0;background:none;color:#fff;font-size:14px;outline:0}
.mv-clear{width:28px;height:28px;border-radius:8px;border:0;background:rgba(255,255,255,.08);color:#cbd5e1;font-size:12px;cursor:pointer}
.mv-go{height:38px;padding:0 16px;border:0;border-radius:11px;background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;font:700 13px inherit;cursor:pointer}
.mv-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:12px;padding:4px;border-radius:14px;background:rgba(4,7,15,.72);border:1px solid rgba(255,255,255,.08)}
.mv-tabs button{height:38px;border:0;border-radius:10px;background:none;color:#94a3b8;font:700 12.5px inherit;cursor:pointer;white-space:nowrap}
.mv-tabs button.on{background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff}
.mv-tabs em{font-style:normal;margin-left:3px;padding:1px 5px;border-radius:999px;background:rgba(255,255,255,.2);font-size:10px}
.mv-err{margin-top:12px;padding:10px 14px;border-radius:12px;font-size:12.5px;background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.35);color:#fecaca}
.mv-sec{margin-top:26px}.mv-sec h2{margin:0 0 12px;font-size:18px;font-weight:800}.mv-empty{font-size:13px;color:#94a3b8}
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
.mc-sk.grid{width:100%;height:240px;border-radius:15px;background:linear-gradient(90deg,rgba(255,255,255,.04),rgba(239,68,68,.1),rgba(255,255,255,.04));background-size:200% 100%;animation:sh 1.3s infinite}
@keyframes sh{0%{background-position:200% 0}100%{background-position:-200% 0}}
.mv-ov{position:fixed;inset:0;z-index:9999;overflow-y:auto;background:rgba(5,7,13,.98);backdrop-filter:blur(12px)}
.mv-ov-in{max-width:740px;margin:0 auto;padding:calc(78px + env(safe-area-inset-top)) 14px 40px}
.mv-ov-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.mv-back{display:inline-flex;align-items:center;gap:4px;padding:7px 14px 7px 8px;border-radius:999px;border:0;background:rgba(255,255,255,.14);color:#fff;font:700 13.5px inherit;cursor:pointer}
.mv-ov-lbl{font-size:11px;letter-spacing:.14em;color:#cbd5e1;font-weight:800}
.mv-detail{padding:16px;border-radius:22px;background:rgba(13,18,32,.95);border:1px solid rgba(255,255,255,.09)}
.mv-dload{display:flex;align-items:center;justify-content:center;gap:10px;padding:34px 10px;color:#94a3b8;font-size:13px}
.mv-spin{width:18px;height:18px;border-radius:50%;border:2.5px solid rgba(255,255,255,.2);border-top-color:#ef4444;animation:rot .7s linear infinite}
@keyframes rot{to{transform:rotate(360deg)}}
.mv-player-wrap{margin-bottom:14px}
.mv-player{position:relative;aspect-ratio:16/9;border-radius:16px 16px 0 0;overflow:hidden;background:#000}
.mv-player:fullscreen,.mv-player:-webkit-full-screen{border-radius:0;aspect-ratio:auto;width:100vw;height:100vh}
.mv-player iframe,.mv-player video{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000;object-fit:contain}
.mv-player:fullscreen video,.mv-player:-webkit-full-screen video{width:100vw!important;height:100vh!important;object-fit:cover}
.mv-pbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:9px 12px;border-radius:0 0 14px 14px;background:rgba(6,10,20,.96);border:1px solid rgba(255,255,255,.09);border-top:0}
.mv-pacts{display:flex;align-items:center;gap:6px;flex:none}
.mv-qsel{display:flex;align-items:center;gap:8px;min-width:0}
.mv-qlabel{font-size:11.5px;font-weight:700;color:#94a3b8;white-space:nowrap}
.mv-qsel select{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.15);border-radius:8px;padding:5px 8px;font:700 12px inherit;outline:0;max-width:170px;cursor:pointer}
.mv-qsel select option{background:#0f172a;color:#fff}
.mv-qpill{padding:4px 9px;border-radius:8px;background:rgba(239,68,68,.18);color:#fca5a5;font-size:11.5px;font-weight:800}
.mv-fsbtn{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:9px;border:0;background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff;font:700 12px inherit;cursor:pointer;white-space:nowrap}
.mv-pmode{display:flex;gap:8px;margin-bottom:14px}
.mv-pmode button{padding:6px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#cbd5e1;font:700 12px inherit;cursor:pointer}
.mv-pmode button.on{background:#ef4444;border-color:#ef4444;color:#fff}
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
.mv-dlrow{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;border-radius:13px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09)}
.mv-dlrow.locked{border-color:rgba(245,158,11,.35);background:rgba(245,158,11,.08)}
.mv-dlrow.sm{padding:8px 11px}
.mv-dlmeta{min-width:0;flex:1}.mv-dlmeta strong{display:block;font-size:13px}.mv-dlmeta small{font-size:11px;color:#94a3b8}
.mv-dlacts{display:flex;align-items:center;gap:6px;flex:none}
.mv-wbtn{padding:6px 10px;border:0;border-radius:9px;background:rgba(255,255,255,.12);color:#fff;font:700 11.5px inherit;cursor:pointer;white-space:nowrap}
.mv-dlrow .tag{padding:6px 11px;border-radius:9px;background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;text-decoration:none;font-size:11.5px;font-weight:700;white-space:nowrap}
.mv-dlrow.locked .tag{background:rgba(245,158,11,.2);color:#fbbf24}
.mv-seasons{margin-top:16px;display:flex;flex-direction:column;gap:12px}
.mv-eps{display:flex;flex-direction:column;gap:7px}
.mv-ep{border-radius:12px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);overflow:hidden}
.mv-ep button{width:100%;display:flex;align-items:center;justify-content:space-between;padding:11px 13px;border:0;background:none;color:#f8fafc;font:600 12.5px inherit;cursor:pointer;text-align:left}
.mv-ep button.on{background:rgba(239,68,68,.14)}.mv-ep em{font-style:normal;font-size:11px;font-weight:700;color:#f87171}
.mv-eplinks{padding:8px 10px 10px;display:flex;flex-direction:column;gap:6px;background:rgba(0,0,0,.25)}
.pm-ov{position:fixed;inset:0;z-index:10020;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(2,6,23,.78);backdrop-filter:blur(10px)}
.pm-card{width:100%;max-width:360px;padding:24px 20px 18px;border-radius:24px;text-align:center;background:linear-gradient(180deg,#182238,#0d1323);border:1px solid rgba(251,191,36,.35);box-shadow:0 30px 70px rgba(0,0,0,.85)}
.pm-ico{width:56px;height:56px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;background:rgba(245,158,11,.18);font-size:24px;border:1px solid rgba(251,191,36,.4)}
.pm-card h3{margin:0 0 8px;font-size:19px;font-weight:800}.pm-card p{margin:0 0 18px;font-size:13.5px;line-height:1.55;color:#cbd5e1}
.pm-btn{width:100%;height:46px;border:0;border-radius:999px;background:linear-gradient(135deg,#f59e0b,#fbbf24);color:#1a0f00;font-weight:800;font-size:14.5px;margin-bottom:8px;cursor:pointer}
.pm-close{width:100%;height:38px;border:0;border-radius:999px;background:rgba(255,255,255,.07);color:#cbd5e1;font-weight:700;font-size:13px;cursor:pointer}
`
