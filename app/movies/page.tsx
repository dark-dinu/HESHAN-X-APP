'use client'
import { useCallback, useEffect, useState, type FormEvent, type MouseEvent } from 'react'

type MediaTab = 'movie' | 'tv'
type Lang = 'en' | 'si' | 'ar'
type UserInfo = { plan?: 'normal' | 'premium'; isOwner?: boolean; email?: string; name?: string }

type SearchItem = {
  title: string
  url: string
  image: string
  year?: string
  rating?: string
  quality?: string
}

type DownloadLink = {
  quality: string
  size: string
  url: string
  server?: string
}

type EpisodeItem = {
  title: string
  epNumber: string
  url: string
}

type SeasonGroup = {
  season: string
  episodes: EpisodeItem[]
}

type DetailData = {
  title: string
  image: string
  description: string
  rating?: string
  year?: string
  genres?: string[]
  downloads: DownloadLink[]
  seasons: SeasonGroup[]
}

const I18N: Record<Lang, { lockTitle: string; lockMsg: string; unlockBtn: string; close: string; back: string }> = {
  en: {
    lockTitle: 'Premium Feature',
    lockMsg: 'Normal users can browse movies & TV shows for free. Unlock Premium to access direct download links.',
    unlockBtn: 'Unlock Premium',
    close: 'Close',
    back: 'Back',
  },
  si: {
    lockTitle: 'Premium විශේෂාංගයකි',
    lockMsg: 'සාමාන්‍ය (Normal) පරිශීලකයින්ට නොමිලේ Movies & TV Shows බලන්න පුළුවන්. Direct Download links ගන්න Premium Unlock කරගන්න.',
    unlockBtn: 'Premium Unlock කරන්න',
    close: 'වසන්න',
    back: 'ආපසු',
  },
  ar: {
    lockTitle: 'ميزة بريميوم',
    lockMsg: 'يمكن للمستخدمين العاديين تصفح الأفلام والمسلسلات مجانًا. قم بترقية حسابك إلى بريميوم للحصول على روابط التنزيل المباشرة.',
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

// In-memory cache so repeated searches and details open instantly
const apiCache = new Map<string, { at: number; data: any }>()

async function fetchMovieApi(action: string, q: string) {
  const key = `${action}::${q}`
  const hit = apiCache.get(key)
  if (hit && Date.now() - hit.at < 15 * 60_000) return hit.data

  const res = await fetch(
    `/api/movies?action=${encodeURIComponent(action)}&q=${encodeURIComponent(q)}`,
    { cache: 'no-store' }
  )
  const json = await res.json().catch(() => ({}))

  if (res.ok && json?.ok) {
    apiCache.set(key, { at: Date.now(), data: json.data })
    return json.data
  }

  if (json?.fallbackUrl) {
    const directRes = await fetch(json.fallbackUrl)
    if (directRes.ok) {
      const data = await directRes.json()
      apiCache.set(key, { at: Date.now(), data })
      return data
    }
  }

  throw new Error(json?.error || 'Failed to fetch from SinhalaSub API.')
}

function extractResults(raw: any): SearchItem[] {
  const payload = raw?.result || raw?.results || raw?.data || raw
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.results)
    ? payload.results
    : Array.isArray(payload?.items)
    ? payload.items
    : []

  return list
    .map((item: any) => ({
      title: String(item?.title || item?.name || 'Untitled'),
      url: String(item?.url || item?.link || ''),
      image: String(item?.image || item?.poster || item?.thumb || item?.thumbnail || ''),
      year: item?.year ? String(item.year) : '',
      rating: item?.rating || item?.imdb ? String(item.rating || item.imdb) : '',
      quality: item?.quality ? String(item.quality) : '',
    }))
    .filter((x: SearchItem) => x.url)
}

function extractLinks(raw: any): DownloadLink[] {
  const payload = raw?.result || raw?.data || raw
  const candidates =
    payload?.downloads ||
    payload?.dl_links ||
    payload?.links ||
    payload?.download_links ||
    (Array.isArray(payload) ? payload : [])

  if (!Array.isArray(candidates)) return []

  return candidates
    .map((d: any) => ({
      quality: String(d?.quality || d?.resolution || d?.label || d?.title || 'HD Download'),
      size: String(d?.size || d?.fileSize || ''),
      url: String(d?.url || d?.link || d?.dl_link || d?.download || ''),
      server: String(d?.server || d?.host || ''),
    }))
    .filter((x: DownloadLink) => x.url)
}

function extractDetails(raw: any, fallback: SearchItem): DetailData {
  const payload = raw?.result || raw?.data || raw
  const downloads = extractLinks(payload)

  const seasons: SeasonGroup[] = []
  const rawSeasons = payload?.seasons || payload?.episodes_by_season
  const rawEpisodes = payload?.episodes

  if (Array.isArray(rawSeasons)) {
    rawSeasons.forEach((s: any, idx: number) => {
      const eps = Array.isArray(s?.episodes) ? s.episodes : []
      seasons.push({
        season: String(s?.season || s?.title || `Season ${idx + 1}`),
        episodes: eps
          .map((ep: any, eIdx: number) => ({
            title: String(ep?.title || ep?.name || `Episode ${eIdx + 1}`),
            epNumber: String(ep?.episode || ep?.ep || eIdx + 1),
            url: String(ep?.url || ep?.link || ''),
          }))
          .filter((e: EpisodeItem) => e.url),
      })
    })
  } else if (Array.isArray(rawEpisodes)) {
    seasons.push({
      season: 'All Episodes',
      episodes: rawEpisodes
        .map((ep: any, eIdx: number) => ({
          title: String(ep?.title || ep?.name || `Episode ${eIdx + 1}`),
          epNumber: String(ep?.episode || ep?.ep || eIdx + 1),
          url: String(ep?.url || ep?.link || ''),
        }))
        .filter((e: EpisodeItem) => e.url),
    })
  }

  return {
    title: String(payload?.title || payload?.name || fallback.title),
    image: String(payload?.image || payload?.poster || fallback.image),
    description: String(
      payload?.description || payload?.plot || payload?.synopsis || 'Sinhala Subtitles Available'
    ),
    rating: payload?.rating || payload?.imdb ? String(payload.rating || payload.imdb) : fallback.rating,
    year: payload?.year ? String(payload.year) : fallback.year,
    genres: Array.isArray(payload?.genres) ? payload.genres.map(String) : [],
    downloads,
    seasons,
  }
}

export default function MoviesHubPage() {
  const [lang, setLang] = useState<Lang>('en')
  const [user, setUser] = useState<UserInfo | null>(null)
  const [premiumModal, setPremiumModal] = useState(false)

  const [tab, setTab] = useState<MediaTab>('movie')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [selectedItem, setSelectedItem] = useState<SearchItem | null>(null)
  const [details, setDetails] = useState<DetailData | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const [activeEpUrl, setActiveEpUrl] = useState('')
  const [epLinks, setEpLinks] = useState<DownloadLink[]>([])
  const [epLoading, setEpLoading] = useState(false)

  const t = I18N[lang]
  const isPremium = Boolean(user?.isOwner || user?.plan === 'premium')

  useEffect(() => {
    setLang(detectLang())
    fetch('/api/auth', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.user) setUser(d.user) })
      .catch(() => {})
  }, [])

  const handleDownloadClick = useCallback((e: MouseEvent, url: string) => {
    if (!isPremium) {
      e.preventDefault()
      setLang(detectLang())
      setPremiumModal(true)
      return
    }
    if (!url) e.preventDefault()
  }, [isPremium])

  const handleSearch = async (e?: FormEvent, customQuery?: string, customTab?: MediaTab) => {
    if (e) e.preventDefault()
    const activeTab = customTab || tab
    const q = (customQuery !== undefined ? customQuery : query).trim()
    if (!q) return

    setLoading(true)
    setError('')
    setSelectedItem(null)
    setDetails(null)

    try {
      const action = activeTab === 'movie' ? 'search' : 'tv-search'
      const raw = await fetchMovieApi(action, q)
      const parsed = extractResults(raw)
      setResults(parsed)
      if (parsed.length === 0) {
        setError('No matching titles found. Try another keyword.')
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch from SinhalaSub API.')
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  const openItemDetails = async (item: SearchItem) => {
    setSelectedItem(item)
    setDetails(null)
    setActiveEpUrl('')
    setEpLinks([])
    setDetailLoading(true)
    setError('')

    try {
      const action = tab === 'movie' ? 'infodl' : 'tv-info'
      const raw = await fetchMovieApi(action, item.url)
      setDetails(extractDetails(raw, item))
    } catch (err: any) {
      setError(err?.message || 'Could not load details.')
    } finally {
      setDetailLoading(false)
    }
  }

  const fetchEpisodeLinks = async (ep: EpisodeItem) => {
    setActiveEpUrl(ep.url)
    setEpLinks([])
    setEpLoading(true)

    try {
      const raw = await fetchMovieApi('tv-dl', ep.url)
      setEpLinks(extractLinks(raw))
    } catch {}
    finally {
      setEpLoading(false)
    }
  }

  const switchTab = (nextTab: MediaTab) => {
    setTab(nextTab)
    setSelectedItem(null)
    setDetails(null)
    setResults([])
    setError('')
  }

  return (
    <main className="mv-root">
      <style>{css}</style>

      <div className="mv-wrap">
        {/* Polished Glass Hero Header + Search + Tabs */}
        <header className="mv-top">
          <div className="mv-badge">
            <span className="mv-dot" />
            <span>HESHAN OFC STUDIO</span>
            <i className="mv-sep" />
            <span className="mv-hi">SINHALA SUB</span>
          </div>

          <h1 className="mv-title">
            Movies &amp; <span>TV Shows</span>
          </h1>
          <p className="mv-sub">
            Browse Sinhala subtitled movies &amp; TV series • Download in 1080p &amp; 720p.
          </p>

          <form onSubmit={(e) => handleSearch(e)} className="mv-search">
            <svg className="mv-sico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'movie'
                  ? 'Search movies (e.g. Avatar, Deadpool)...'
                  : 'Search TV shows (e.g. Squid Game)...'
              }
            />
            {query && (
              <button
                type="button"
                className="mv-clear"
                onClick={() => setQuery('')}
                aria-label="Clear"
              >
                ✕
              </button>
            )}
            <button type="submit" disabled={loading || !query.trim()} className="mv-go">
              {loading ? '...' : 'Search'}
            </button>
          </form>

          <nav className="mv-tabs" aria-label="Media type">
            <button
              type="button"
              className={`mv-tab ${tab === 'movie' ? 'active' : ''}`}
              onClick={() => switchTab('movie')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <rect x="2" y="3" width="20" height="18" rx="3" />
                <path d="M7 3v18M17 3v18M2 9h5M2 15h5M17 9h5M17 15h5" />
              </svg>
              <span>Movies</span>
            </button>

            <button
              type="button"
              className={`mv-tab ${tab === 'tv' ? 'active' : ''}`}
              onClick={() => switchTab('tv')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <rect x="2" y="7" width="20" height="14" rx="2.5" />
                <path d="m17 2-5 5-5-5" />
              </svg>
              <span>TV Series</span>
            </button>
          </nav>
        </header>

        {!selectedItem && results.length === 0 && !loading && (
          <div className="mv-chips">
            {(tab === 'movie'
              ? ['Avatar', 'Deadpool', 'Venom', 'Pushpa', 'Spider-Man']
              : ['House of the Dragon', 'Stranger Things', 'Squid Game', 'Money Heist']
            ).map((tag) => (
              <button
                key={tag}
                type="button"
                className="mv-chip"
                onClick={() => {
                  setQuery(tag)
                  handleSearch(undefined, tag, tab)
                }}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {error && <div className="mv-err" role="alert">{error}</div>}

        {loading && (
          <div className="mv-grid">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="mv-skel" />
            ))}
          </div>
        )}

        {!selectedItem && !loading && results.length > 0 && (
          <section className="mv-grid">
            {results.map((item, idx) => (
              <button
                key={idx}
                type="button"
                className="mv-card"
                onClick={() => openItemDetails(item)}
              >
                <div className="mv-poster-wrap">
                  {item.image ? (
                    <img src={item.image} alt={item.title} loading="lazy" decoding="async" />
                  ) : (
                    <div className="mv-no-img">NO POSTER</div>
                  )}
                  <span className="mv-sub-tag">SIN SUB</span>
                  {item.rating && <span className="mv-rate-tag">★ {item.rating}</span>}
                </div>
                <div className="mv-card-body">
                  <h3>{item.title}</h3>
                  {item.year && <span>{item.year}</span>}
                </div>
              </button>
            ))}
          </section>
        )}
      </div>

      {/* Full-Screen Details Modal with Back Button below Navbar */}
      {selectedItem && (
        <div className="mv-overlay" role="dialog" aria-label={selectedItem.title}>
          <div className="mv-overlay-in">
            <div className="mv-ov-top">
              <button
                type="button"
                className="mv-back"
                onClick={() => {
                  setSelectedItem(null)
                  setDetails(null)
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="m15 18-6-6 6-6" />
                </svg>
                <span>{t.back}</span>
              </button>
              <span className="mv-ov-label">{tab === 'movie' ? 'MOVIE DETAILS' : 'TV SERIES'}</span>
              <i className="mv-ov-sp" />
            </div>

            <div className="mv-detail">
              {detailLoading ? (
                <div className="mv-detail-load">
                  <span className="mv-spin" />
                  <span>Loading SinhalaSub links...</span>
                </div>
              ) : details ? (
                <>
                  <div className="mv-detail-top">
                    {details.image && (
                      <img src={details.image} alt={details.title} className="mv-detail-poster" />
                    )}
                    <div className="mv-detail-meta">
                      <h2>{details.title}</h2>
                      <div className="mv-badges">
                        {details.year && <span className="mv-b">{details.year}</span>}
                        {details.rating && <span className="mv-b gold">★ {details.rating}</span>}
                        <span className="mv-b sub">Sinhala Sub</span>
                      </div>
                      <p>{details.description}</p>
                    </div>
                  </div>

                  {details.downloads.length > 0 && (
                    <div className="mv-dl-box">
                      <h3>Direct Download Links</h3>
                      <div className="mv-dl-list">
                        {details.downloads.map((dl, idx) => (
                          <a
                            key={idx}
                            href={isPremium ? dl.url : '#'}
                            target={isPremium ? '_blank' : undefined}
                            rel={isPremium ? 'noopener noreferrer' : undefined}
                            className={`mv-dl-btn ${!isPremium ? 'locked' : ''}`}
                            onClick={(e) => handleDownloadClick(e, dl.url)}
                          >
                            <div>
                              <strong>{dl.quality}</strong>
                              <span>
                                {dl.size ? dl.size : 'Direct Link'}
                                {dl.server ? ` • ${dl.server}` : ''}
                              </span>
                            </div>
                            <span className="mv-dl-tag">
                              {isPremium ? 'Download ↓' : '🔒 Premium'}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {details.seasons.length > 0 && (
                    <div className="mv-seasons">
                      {details.seasons.map((s, sIdx) => (
                        <div key={sIdx} className="mv-season-block">
                          <h3>{s.season}</h3>
                          <div className="mv-ep-list">
                            {s.episodes.map((ep, eIdx) => {
                              const isOpen = activeEpUrl === ep.url
                              return (
                                <div key={eIdx} className="mv-ep-item">
                                  <button
                                    type="button"
                                    className={`mv-ep-btn ${isOpen ? 'active' : ''}`}
                                    onClick={() => fetchEpisodeLinks(ep)}
                                  >
                                    <span>{ep.title}</span>
                                    <span className="mv-ep-act">
                                      {isOpen && epLoading ? 'Loading...' : 'Get Links ↓'}
                                    </span>
                                  </button>

                                  {isOpen && !epLoading && (
                                    <div className="mv-ep-links">
                                      {epLinks.length === 0 ? (
                                        <div className="mv-ep-none">No direct links found for this episode.</div>
                                      ) : (
                                        epLinks.map((link, lIdx) => (
                                          <a
                                            key={lIdx}
                                            href={isPremium ? link.url : '#'}
                                            target={isPremium ? '_blank' : undefined}
                                            rel={isPremium ? 'noopener noreferrer' : undefined}
                                            className={`mv-dl-btn small ${!isPremium ? 'locked' : ''}`}
                                            onClick={(e) => handleDownloadClick(e, link.url)}
                                          >
                                            <div>
                                              <strong>{link.quality}</strong>
                                              {link.size && <span>{link.size}</span>}
                                            </div>
                                            <span className="mv-dl-tag">
                                              {isPremium ? 'Download ↓' : '🔒 Premium'}
                                            </span>
                                          </a>
                                        ))
                                      )}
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
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Multi-Language Premium Lock Modal */}
      {premiumModal && (
        <div className="pm-ov" role="dialog" aria-modal="true" dir={lang === 'ar' ? 'rtl' : 'ltr'} onClick={() => setPremiumModal(false)}>
          <div className="pm-card" onClick={(e) => e.stopPropagation()}>
            <div className="pm-ico">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <rect x="5" y="11" width="14" height="9" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
            </div>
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

const css = `
.mv-root{min-height:100vh;padding:12px 14px 100px;color:#f8fafc;
  background:radial-gradient(circle at 50% 0%,rgba(220,38,38,.18),transparent 45%),#05070d;
  font-family:Inter,system-ui,-apple-system,sans-serif}
.mv-wrap{max-width:680px;margin:0 auto}

/* Polished Glass Header, Search & Segmented Tabs */
.mv-top{position:relative;z-index:50;padding:18px 16px 16px;border-radius:24px;
  background:linear-gradient(180deg,rgba(26,18,24,.78),rgba(10,12,20,.72));
  border:1px solid rgba(255,255,255,.08);
  box-shadow:0 20px 50px -20px rgba(0,0,0,.78),0 1px 0 rgba(255,255,255,.06) inset;
  backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
.mv-badge{display:inline-flex;align-items:center;gap:8px;padding:5px 12px;border-radius:999px;margin-bottom:10px;
  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);
  font-size:10px;font-weight:800;letter-spacing:.08em;color:#cbd5e1}
.mv-dot{width:6px;height:6px;border-radius:50%;background:#ef4444;box-shadow:0 0 8px #ef4444}
.mv-sep{width:3px;height:3px;border-radius:50%;background:#64748b}
.mv-hi{color:#fca5a5}
.mv-title{margin:0 0 4px;font-size:29px;font-weight:900;letter-spacing:-.025em;line-height:1.1}
.mv-title span{background:linear-gradient(95deg,#ef4444,#f97316);-webkit-background-clip:text;background-clip:text;color:transparent}
.mv-sub{margin:0 0 15px;font-size:13px;color:#94a3b8}

.mv-search{display:flex;align-items:center;gap:8px;padding:0 6px 0 14px;height:50px;border-radius:16px;
  background:rgba(4,7,15,.9);border:1px solid rgba(255,255,255,.13);transition:border-color .2s,box-shadow .2s}
.mv-search:focus-within{border-color:rgba(239,68,68,.65);box-shadow:0 0 0 3px rgba(239,68,68,.15)}
.mv-sico{color:#64748b;flex:none}
.mv-search:focus-within .mv-sico{color:#ef4444}
.mv-search input{flex:1;min-width:0;height:100%;border:0;background:transparent;color:#fff;font-size:14px;outline:none}
.mv-search input::placeholder{color:#64748b}
.mv-clear{width:28px;height:28px;border-radius:8px;border:0;background:rgba(255,255,255,.08);color:#cbd5e1;font-size:12px;cursor:pointer}
.mv-go{height:38px;padding:0 16px;border:0;border-radius:11px;
  background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;font:700 13px inherit;cursor:pointer}
.mv-go:disabled{opacity:.5;cursor:not-allowed}

.mv-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:12px;padding:4px;border-radius:14px;
  background:rgba(4,7,15,.72);border:1px solid rgba(255,255,255,.08)}
.mv-tab{display:flex;align-items:center;justify-content:center;gap:7px;height:40px;border:0;
  border-radius:10px;background:transparent;color:#94a3b8;font:700 13px inherit;cursor:pointer;transition:all .2s}
.mv-tab.active{background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff;
  box-shadow:0 6px 18px -4px rgba(239,68,68,.45)}

.mv-chips{display:flex;flex-wrap:wrap;gap:7px;margin-top:14px}
.mv-chip{padding:7px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.09);
  background:rgba(255,255,255,.04);color:#cbd5e1;font:600 12px inherit;cursor:pointer;transition:border-color .15s,color .15s}
.mv-chip:hover{border-color:rgba(239,68,68,.45);color:#fff}

.mv-err{margin-top:12px;padding:10px 14px;border-radius:12px;font-size:12.5px;
  background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.35);color:#fecaca}

.mv-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:16px}
@media(min-width:520px){.mv-grid{grid-template-columns:repeat(3,1fr)}}

.mv-skel{height:240px;border-radius:16px;
  background:linear-gradient(90deg,rgba(255,255,255,.04) 25%,rgba(239,68,68,.1) 50%,rgba(255,255,255,.04) 75%);
  background-size:200% 100%;animation:mvShimmer 1.3s infinite}
@keyframes mvShimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}

.mv-card{text-align:left;padding:0;border-radius:16px;overflow:hidden;cursor:pointer;
  background:rgba(15,23,42,.85);border:1px solid rgba(255,255,255,.08);
  content-visibility:auto;contain-intrinsic-size:260px;
  transition:transform .2s ease,border-color .2s ease}
.mv-card:hover{transform:translateY(-3px);border-color:rgba(239,68,68,.45)}
.mv-poster-wrap{position:relative;aspect-ratio:2/3;background:#0f172a}
.mv-poster-wrap img{width:100%;height:100%;object-fit:cover;display:block}
.mv-no-img{height:100%;display:grid;place-items:center;font-size:11px;color:#64748b;font-weight:700}
.mv-sub-tag{position:absolute;top:8px;left:8px;padding:3px 7px;border-radius:6px;
  background:rgba(239,68,68,.9);color:#fff;font-size:9.5px;font-weight:800}
.mv-rate-tag{position:absolute;bottom:8px;right:8px;padding:3px 7px;border-radius:6px;
  background:rgba(2,6,23,.85);color:#facc15;font-size:10.5px;font-weight:800}
.mv-card-body{padding:10px}
.mv-card-body h3{margin:0;font-size:12.5px;font-weight:700;color:#fff;line-height:1.35;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mv-card-body span{display:block;margin-top:4px;font-size:11px;color:#94a3b8}

/* Full-screen detail overlay with Back button below navbar */
.mv-overlay{position:fixed;inset:0;z-index:9999;overflow-y:auto;background:rgba(5,7,13,.97);backdrop-filter:blur(12px)}
.mv-overlay-in{max-width:680px;margin:0 auto;padding:calc(78px + env(safe-area-inset-top)) 14px calc(40px + env(safe-area-inset-bottom))}
.mv-ov-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.mv-back{display:inline-flex;align-items:center;gap:4px;padding:7px 14px 7px 8px;border-radius:999px;
  border:0;background:rgba(255,255,255,.14);color:#fff;font:700 13.5px inherit;cursor:pointer}
.mv-back:active{transform:scale(.95)}
.mv-ov-label{font-size:11px;letter-spacing:.16em;color:#cbd5e1;font-weight:800}
.mv-ov-sp{width:70px}

.mv-detail{padding:16px;border-radius:22px;background:rgba(13,18,32,.95);border:1px solid rgba(255,255,255,.09)}
.mv-detail-load{display:flex;align-items:center;justify-content:center;gap:10px;padding:34px 10px;color:#94a3b8;font-size:13px}
.mv-spin{width:18px;height:18px;border-radius:50%;border:2.5px solid rgba(255,255,255,.2);border-top-color:#ef4444;animation:mvRot .7s linear infinite}
@keyframes mvRot{to{transform:rotate(360deg)}}
.mv-detail-top{display:flex;gap:14px;align-items:flex-start}
.mv-detail-poster{width:108px;border-radius:14px;object-fit:cover;flex-shrink:0;border:1px solid rgba(255,255,255,.12)}
.mv-detail-meta h2{margin:0 0 6px;font-size:18px;font-weight:800;line-height:1.3}
.mv-badges{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.mv-b{font-size:10.5px;font-weight:700;padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.08);color:#cbd5e1}
.mv-b.gold{color:#facc15;background:rgba(250,204,21,.15)}
.mv-b.sub{color:#fca5a5;background:rgba(239,68,68,.18)}
.mv-detail-meta p{margin:0;font-size:12.5px;line-height:1.55;color:#94a3b8}

.mv-dl-box{margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,.08)}
.mv-dl-box h3,.mv-season-block h3{margin:0 0 10px;font-size:13.5px;font-weight:800;color:#fff}
.mv-dl-list{display:flex;flex-direction:column;gap:8px}
.mv-dl-btn{display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:11px 14px;border-radius:13px;text-decoration:none;
  background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);color:#fff}
.mv-dl-btn:hover{border-color:rgba(239,68,68,.5);background:rgba(239,68,68,.12)}
.mv-dl-btn.locked{border-color:rgba(245,158,11,.35);background:rgba(245,158,11,.08)}
.mv-dl-btn strong{display:block;font-size:13px}
.mv-dl-btn span{font-size:11px;color:#94a3b8}
.mv-dl-tag{padding:6px 11px;border-radius:9px;background:linear-gradient(135deg,#ef4444,#dc2626);
  color:#fff !important;font-size:11.5px;font-weight:700;white-space:nowrap}
.mv-dl-btn.locked .mv-dl-tag{background:rgba(245,158,11,.2);color:#fbbf24 !important}

.mv-seasons{margin-top:16px;display:flex;flex-direction:column;gap:14px}
.mv-ep-list{display:flex;flex-direction:column;gap:7px}
.mv-ep-item{border-radius:12px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);overflow:hidden}
.mv-ep-btn{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:11px 13px;border:0;background:transparent;color:#f8fafc;font:600 12.5px inherit;cursor:pointer;text-align:left}
.mv-ep-btn.active{background:rgba(239,68,68,.14)}
.mv-ep-act{font-size:11px;font-weight:700;color:#f87171;white-space:nowrap}
.mv-ep-links{padding:8px 10px 10px;display:flex;flex-direction:column;gap:6px;background:rgba(0,0,0,.25)}
.mv-dl-btn.small{padding:8px 11px}
.mv-ep-none{font-size:11.5px;color:#94a3b8;padding:4px}

/* Premium lock modal */
.pm-ov{position:fixed;inset:0;z-index:10020;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(2,6,23,.78);backdrop-filter:blur(10px)}
.pm-card{width:100%;max-width:360px;padding:24px 20px 18px;border-radius:24px;text-align:center;
  background:linear-gradient(180deg,#182238,#0d1323);border:1px solid rgba(251,191,36,.35);box-shadow:0 30px 70px rgba(0,0,0,.85)}
.pm-ico{width:56px;height:56px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;
  background:rgba(245,158,11,.18);color:#fbbf24;border:1px solid rgba(251,191,36,.4)}
.pm-card h3{margin:0 0 8px;font-size:19px;font-weight:800;color:#fff}
.pm-card p{margin:0 0 18px;font-size:13.5px;line-height:1.55;color:#cbd5e1}
.pm-btn{width:100%;height:46px;border:0;border-radius:999px;background:linear-gradient(135deg,#f59e0b,#fbbf24);
  color:#1a0f00;font-weight:800;font-size:14.5px;margin-bottom:8px;cursor:pointer}
.pm-close{width:100%;height:38px;border:0;border-radius:999px;background:rgba(255,255,255,.07);
  color:#cbd5e1;font-weight:700;font-size:13px;cursor:pointer}
`
