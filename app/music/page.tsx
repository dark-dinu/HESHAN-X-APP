'use client'
import {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  ReactElement,
  ReactNode,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

type TrackItem = {
  id: string
  title: string
  artist: string
  views?: string
  duration?: string
  thumbnail?: string
  url: string
}

type ActiveStream = {
  id: string
  title: string
  artist: string
  thumbnail: string
  downloadUrl: string
}

/* ------------------------------------------------------------------ */
/*  Icons (inline SVG – no emoji, no extra dependency)                 */
/* ------------------------------------------------------------------ */

type IconProps = { size?: number; filled?: boolean; className?: string }

function Svg({
  size = 16,
  filled,
  className,
  children,
  sw = 2,
}: IconProps & { children: ReactNode; sw?: number }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

const IconFlame = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3c.5 3-1.5 4.5-3 6.5C7.5 11.3 7 12.8 7 14a5 5 0 0 0 10 0c0-1.7-.8-3-1.8-4.2-.4 1-1 1.7-1.7 2C14.3 9 13.8 5.5 12 3Z" />
  </Svg>
)
const IconStar = (p: IconProps) => (
  <Svg {...p}>
    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" />
  </Svg>
)
const IconHeadphones = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
    <rect x="3" y="14" width="4" height="7" rx="1.5" />
    <rect x="17" y="14" width="4" height="7" rx="1.5" />
  </Svg>
)
const IconGlobe = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
  </Svg>
)
const IconHeart = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.900 3.600 4.500 7 4.500c2 0 3.600 1.100 5 3 1.400-1.900 3-3 5-3 3.400 0 5.400 3.400 4.200 6.700-1.700 4.700-9.200 9.300-9.200 9.300Z" />
  </Svg>
)
const IconSearch = (p: IconProps) => (
  <Svg {...p} sw={2.1}>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </Svg>
)
const IconNote = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 18V5l12-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="16" r="3" />
  </Svg>
)
const IconArrowUpRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 17 17 7M7 7h10v10" />
  </Svg>
)
const IconAlert = (p: IconProps) => (
  <Svg {...p} sw={2.2}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 8v4M12 16h.01" />
  </Svg>
)
const IconPlay = (p: IconProps) => (
  <Svg {...p} filled>
    <path d="M7 4.500v15a1 1 0 0 0 1.500.9l12-7.500a1 1 0 0 0 0-1.700l-12-7.500A1 1 0 0 0 7 4.500Z" />
  </Svg>
)
const IconPause = (p: IconProps) => (
  <Svg {...p} filled>
    <rect x="6" y="4" width="4" height="16" rx="1.2" />
    <rect x="14" y="4" width="4" height="16" rx="1.2" />
  </Svg>
)
const IconPrev = (p: IconProps) => (
  <Svg {...p} filled>
    <path d="M6 6h2v12H6zM9.500 12l8.500 6V6z" />
  </Svg>
)
const IconNext = (p: IconProps) => (
  <Svg {...p} filled>
    <path d="M16 6h2v12h-2zM6 18l8.500-6L6 6z" />
  </Svg>
)
const IconDownload = (p: IconProps) => (
  <Svg {...p} sw={2.4}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
  </Svg>
)
const IconSkipAuto = (p: IconProps) => (
  <Svg {...p}>
    <path d="m5 5 9 7-9 7V5ZM19 5v14" />
  </Svg>
)
const IconRepeat = (p: IconProps) => (
  <Svg {...p}>
    <path d="m17 2 4 4-4 4" />
    <path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4" />
    <path d="M21 13v2a3 3 0 0 1-3 3H3" />
  </Svg>
)
const IconVerified = ({ size = 13 }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="#38bdf8" style={{ flexShrink: 0 }} aria-hidden="true">
    <path d="M12 2L14.8 4.4L18.4 4.1L19.4 7.6L22.3 9.7L21 13.1L22.3 16.5L19.4 18.6L18.4 22.1L14.8 21.8L12 24.2L9.2 21.8L5.6 22.1L4.6 18.6L1.7 16.5L3 13.1L1.7 9.7L4.6 7.6L5.6 4.1L9.2 4.4L12 2ZM10.5 16.5L17 10L15.6 8.6L10.5 13.7L8.4 11.6L7 13L10.5 16.5Z" />
  </svg>
)

type Category = { id: string; label: string; query: string; icon: ReactElement }

const CATEGORIES: Category[] = [
  { id: 'most_searched', label: 'Most Searched', query: 'Sinhala Trending Songs 2026', icon: <IconFlame size={14} /> },
  { id: 'sinhala_top', label: 'Sinhala Top', query: 'Kamali Dewiyo Lelena Sinhala', icon: <IconStar size={14} /> },
  { id: 'dilu_beats', label: 'DILU Beats', query: 'DILU Beats', icon: <IconHeadphones size={14} /> },
  { id: 'global_viral', label: 'Global Viral', query: 'Ed Sheeran The Weeknd Top Hits', icon: <IconGlobe size={14} /> },
  { id: 'liked', label: 'Liked', query: '', icon: <IconHeart size={14} /> },
]

/* ------------------------------------------------------------------ */
/*  Track card – memoized so audio time updates never re-render grid   */
/* ------------------------------------------------------------------ */

type CardProps = {
  track: TrackItem
  idx: number
  loading: boolean
  current: boolean
  playing: boolean
  liked: boolean
  fire: boolean
  onPlay: (t: TrackItem) => void
  onLike: (e: ReactMouseEvent, t: TrackItem) => void
}

const TrackCard = memo(function TrackCard({
  track,
  idx,
  loading,
  current,
  playing,
  liked,
  fire,
  onPlay,
  onLike,
}: CardProps) {
  return (
    <article
      className={`mh-yt-card ${current ? 'active' : ''}`}
      style={{ ['--n' as any]: Math.min(idx, 8) }}
      onClick={() => !loading && onPlay(track)}
    >
      <div className="mh-yt-media">
        {track.thumbnail ? (
          <img src={track.thumbnail} alt={track.title} className="mh-yt-img" loading="lazy" decoding="async" />
        ) : (
          <div className="mh-yt-fallback">
            <IconNote size={34} />
          </div>
        )}

        <div className="mh-yt-shade" />

        <span className="mh-yt-rank">
          {fire && <IconFlame size={12} />}#{idx + 1}
        </span>

        <button
          type="button"
          onClick={(e) => onLike(e, track)}
          aria-label="Like song"
          aria-pressed={liked}
          className={`mh-like-btn ${liked ? 'liked' : ''}`}
        >
          <IconHeart size={15} filled={liked} />
        </button>

        {track.duration && <span className="mh-yt-dur">{track.duration}</span>}

        <button
          type="button"
          className={`mh-yt-play ${current ? 'on' : ''}`}
          disabled={loading}
          aria-label={`Play ${track.title}`}
        >
          {loading ? <span className="mh-spinner sm" /> : current && playing ? <IconPause size={16} /> : <IconPlay size={16} />}
        </button>
      </div>

      <div className="mh-yt-body">
        <div className="mh-yt-avatar">
          {track.thumbnail ? <img src={track.thumbnail} alt="" loading="lazy" decoding="async" /> : <IconNote size={15} />}
        </div>

        <div className="mh-yt-text">
          <h4 className="mh-yt-title">{track.title}</h4>
          <div className="mh-yt-artist">
            <span>{track.artist}</span>
            <IconVerified size={13} />
          </div>
          <div className="mh-yt-stats">
            <span>{track.views || 'HD Audio'}</span>
            <i className="mh-sep" />
            <span className="mh-yt-hq">320kbps MP3</span>
          </div>
        </div>
      </div>
    </article>
  )
})

export default function MusicHubPage() {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [activeCategory, setActiveCategory] = useState('most_searched')
  const [isDefaultFeed, setIsDefaultFeed] = useState(true)
  const [searching, setSearching] = useState(true)
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null)
  const [tracks, setTracks] = useState<TrackItem[]>([])
  const [likedTracks, setLikedTracks] = useState<TrackItem[]>([])
  const [activeStream, setActiveStream] = useState<ActiveStream | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [autoNext, setAutoNext] = useState(true)
  const [repeatOne, setRepeatOne] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState('')

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const searchWrapRef = useRef<HTMLDivElement | null>(null)
  const skipNextSuggestRef = useRef(false)

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00'
    const m = Math.floor(sec / 60)
    const s = Math.floor(sec % 60)
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem('heshan_liked_tracks')
      if (saved) setLikedTracks(JSON.parse(saved))
    } catch {}
  }, [])

  const loadMostSearched = async () => {
    setError('')
    setSearching(true)
    setIsDefaultFeed(true)
    try {
      let siteTop: TrackItem[] = []
      try {
        const trendRes = await fetch('/api/music/trending', { cache: 'no-store' })
        if (trendRes.ok) {
          const trendData = await trendRes.json()
          if (Array.isArray(trendData?.tracks)) siteTop = trendData.tracks
        }
      } catch {}

      if (siteTop.length >= 4) {
        setTracks(siteTop)
        setSearching(false)
        return
      }

      const res = await fetch(`/api/music/search?q=${encodeURIComponent(CATEGORIES[0].query)}`)
      const data = await res.json()
      const catalog: TrackItem[] = Array.isArray(data?.tracks) ? data.tracks : []
      const existingIds = new Set(siteTop.map((t) => t.id))
      const merged = [...siteTop, ...catalog.filter((c) => !existingIds.has(c.id))]
      setTracks(merged)
    } catch {
      setError('Unable to load tracks right now. Please try again.')
    } finally {
      setSearching(false)
    }
  }

  const fetchTracks = async (searchTerm: string, isAuto = false) => {
    setError('')
    setSearching(true)
    try {
      const res = await fetch(`/api/music/search?q=${encodeURIComponent(searchTerm)}`)
      const data = await res.json()
      if (!res.ok) {
        if (!isAuto) setTracks([])
        setError(data.error || 'No matching tracks found.')
      } else {
        const list: TrackItem[] = data.tracks || []
        setTracks(list)
        setIsDefaultFeed(isAuto)

        if (!isAuto && list.length > 0) {
          fetch('/api/music/trending', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'record_search', tracks: list }),
          }).catch(() => {})
        }
      }
    } catch {
      setError('Unable to load tracks right now. Please try again.')
    } finally {
      setSearching(false)
    }
  }

  useEffect(() => {
    loadMostSearched()
  }, [])

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  useEffect(() => {
    if (skipNextSuggestRef.current) {
      skipNextSuggestRef.current = false
      return
    }

    const trimmed = query.trim()
    const isUrl =
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.includes('youtu') ||
      trimmed.includes('spotify.com')

    if (trimmed.length < 2 || isUrl) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        })
        const data = await res.json()
        const list = Array.isArray(data?.suggestions) ? data.suggestions : []
        setSuggestions(list)
        setShowSuggestions(list.length > 0)
      } catch {}
    }, 240)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const playTrack = useCallback(async (track: TrackItem) => {
    setError('')
    setLoadingTrackId(track.id)
    try {
      const params = new URLSearchParams({
        url: track.url,
        title: track.title,
        artist: track.artist,
        quality: '320kbps',
      })
      const res = await fetch(`/api/music/download?${params.toString()}`)
      const data = await res.json()
      if (!res.ok || !data.downloadUrl) {
        setError(data.error || 'Could not load audio stream.')
        return
      }

      const finalTitle = data.title && data.title !== 'Spotify Track' ? data.title : track.title
      const finalArtist = data.artist || track.artist
      const finalThumb = track.thumbnail || data.thumbnail || ''

      setActiveStream({
        id: track.id,
        title: finalTitle,
        artist: finalArtist,
        thumbnail: finalThumb,
        downloadUrl: data.downloadUrl,
      })
      setCurrentTime(0)
      setDuration(0)

      fetch('/api/music/trending', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'record_play',
          track: { ...track, title: finalTitle, artist: finalArtist, thumbnail: finalThumb },
        }),
      }).catch(() => {})
    } catch {
      setError('Network error while loading audio.')
    } finally {
      setLoadingTrackId(null)
    }
  }, [])

  useEffect(() => {
    if (!activeStream || !audioRef.current) return
    const el = audioRef.current
    el.pause()
    el.load()
    el.play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false))

    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: activeStream.title,
        artist: activeStream.artist || 'HESHAN OFC Studio',
        album: 'HESHAN OFC Music Hub',
        artwork: activeStream.thumbnail
          ? [{ src: activeStream.thumbnail, sizes: '512x512', type: 'image/jpeg' }]
          : [],
      })
      navigator.mediaSession.setActionHandler('play', () => {
        audioRef.current?.play()
        setIsPlaying(true)
      })
      navigator.mediaSession.setActionHandler('pause', () => {
        audioRef.current?.pause()
        setIsPlaying(false)
      })
      navigator.mediaSession.setActionHandler('previoustrack', () => playAdjacent(-1))
      navigator.mediaSession.setActionHandler('nexttrack', () => playAdjacent(1))
    }
  }, [activeStream])

  const handleSearch = async (customQuery?: string) => {
    const q = (customQuery ?? query).trim()
    setShowSuggestions(false)
    if (!q) {
      setError('Enter a song title, artist, or Spotify / YouTube link.')
      return
    }
    skipNextSuggestRef.current = true
    setQuery(q)
    setError('')

    const isDirectLink =
      q.includes('open.spotify.com/track/') ||
      q.includes('youtube.com/watch') ||
      q.includes('youtu.be/') ||
      q.includes('youtube.com/shorts/')

    if (isDirectLink) {
      await playTrack({
        id: 'direct_' + Date.now(),
        title: q.includes('spotify') ? 'Spotify Track' : 'YouTube Audio',
        artist: '320kbps Master Audio',
        url: q,
      })
      return
    }

    await fetchTracks(q, false)
  }

  const handleCategoryClick = (cat: Category) => {
    setActiveCategory(cat.id)
    setQuery('')
    setSuggestions([])
    setShowSuggestions(false)
    setError('')

    if (cat.id === 'most_searched') {
      loadMostSearched()
    } else if (cat.id === 'liked') {
      setIsDefaultFeed(true)
      setTracks(likedTracks)
    } else {
      fetchTracks(cat.query, true)
    }
  }

  const toggleLike = useCallback(
    (e: ReactMouseEvent, track: TrackItem) => {
      e.stopPropagation()
      setLikedTracks((prev) => {
        const exists = prev.some((t) => t.id === track.id)
        const next = exists ? prev.filter((t) => t.id !== track.id) : [track, ...prev]
        try {
          localStorage.setItem('heshan_liked_tracks', JSON.stringify(next))
        } catch {}
        if (activeCategory === 'liked') {
          setTracks(next)
        }
        return next
      })
    },
    [activeCategory]
  )

  const togglePlay = () => {
    const el = audioRef.current
    if (!el) return
    if (el.paused) {
      el.play().then(() => setIsPlaying(true)).catch(() => {})
    } else {
      el.pause()
      setIsPlaying(false)
    }
  }

  const skipSeconds = (delta: number) => {
    const el = audioRef.current
    if (!el) return
    el.currentTime = Math.max(0, Math.min(duration || 0, el.currentTime + delta))
    setCurrentTime(el.currentTime)
  }

  const playAdjacent = (dir: -1 | 1) => {
    if (!activeStream || tracks.length === 0) return
    const idx = tracks.findIndex((t) => t.id === activeStream.id)
    if (idx === -1) {
      playTrack(tracks[0])
      return
    }
    const nextIdx = (idx + dir + tracks.length) % tracks.length
    playTrack(tracks[nextIdx])
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0
  const activeCatObj = CATEGORIES.find((c) => c.id === activeCategory)

  return (
    <main className="mh-root">
      <style>{css}</style>

      {/* Ambient Studio Lighting */}
      <div className="mh-orb mh-orb-red" aria-hidden="true" />
      <div className="mh-orb mh-orb-emerald" aria-hidden="true" />

      <div className="mh-container">
        {/* Hero Header */}
        <header className="mh-hero">
          <div className="mh-pill">
            <span className="mh-dot" />
            <span>HESHAN OFC STUDIO</span>
            <i className="mh-sep" />
            <span className="mh-pill-hi">320KBPS MASTER AUDIO</span>
          </div>

          <h1 className="mh-title">
            Music <span>Hub</span>
          </h1>
          <p className="mh-subtitle">
            Stream trending tracks, discover most searched songs, and download crystal-clear 320kbps MP3s.
          </p>
        </header>

        {/* Glass Search Console */}
        <section className="mh-search-box">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSearch()
            }}
            className="mh-search-form"
          >
            <div className="mh-autocomplete-wrap" ref={searchWrapRef}>
              <div className="mh-input-shell">
                <IconSearch size={18} className="mh-search-ico" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => {
                    if (suggestions.length > 0) setShowSuggestions(true)
                  }}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search song name, artist, or paste link..."
                  aria-label="Search songs or paste link"
                  autoComplete="off"
                />
                {query && (
                  <button
                    type="button"
                    className="mh-clear"
                    onClick={() => {
                      setQuery('')
                      setSuggestions([])
                      setShowSuggestions(false)
                      setError('')
                      setActiveCategory('most_searched')
                      loadMostSearched()
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>

              {showSuggestions && suggestions.length > 0 && (
                <div className="mh-suggest-drop" role="listbox">
                  {suggestions.map((item, i) => (
                    <button
                      key={`${item}-${i}`}
                      type="button"
                      className="mh-suggest-item"
                      style={{ ['--n' as any]: i }}
                      onClick={() => handleSearch(item)}
                    >
                      <IconSearch size={15} className="mh-suggest-ico" />
                      <span className="mh-suggest-text">{item}</span>
                      <IconArrowUpRight size={14} className="mh-suggest-arrow" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" className="mh-btn-primary" disabled={searching}>
              {searching && !isDefaultFeed ? (
                <>
                  <span className="mh-spinner" />
                  Searching Catalog...
                </>
              ) : (
                <>
                  <IconNote size={17} />
                  Search &amp; Stream
                </>
              )}
            </button>
          </form>

          {/* Category Filter Pills */}
          <div className="mh-trending">
            <span className="mh-trending-label">Explore Charts</span>
            <div className="mh-chips">
              {CATEGORIES.map((cat) => {
                const isCatActive = isDefaultFeed && activeCategory === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`mh-chip ${isCatActive ? 'active' : ''}`}
                    onClick={() => handleCategoryClick(cat)}
                  >
                    {cat.icon}
                    <span>{cat.label}</span>
                    {cat.id === 'liked' && likedTracks.length > 0 && (
                      <span className="mh-chip-count">{likedTracks.length}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* Error Alert */}
        {error && (
          <div className="mh-alert" role="alert">
            <IconAlert size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Premium Studio Deck Player */}
        {activeStream && (
          <section className={`mh-player ${isPlaying ? 'playing' : ''}`}>
            <div className="mh-player-glow" aria-hidden="true" />

            <div className="mh-player-top">
              <div className={`mh-art-wrap ${isPlaying ? 'playing' : ''}`}>
                {activeStream.thumbnail ? (
                  <img src={activeStream.thumbnail} alt={activeStream.title} className="mh-art" decoding="async" />
                ) : (
                  <div className="mh-art-fallback">
                    <IconNote size={26} />
                  </div>
                )}
              </div>

              <div className="mh-meta">
                <div className="mh-now-badge">
                  <span className={`mh-eq ${isPlaying ? 'on' : ''}`}>
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  <span>{isPlaying ? 'LIVE AUDIO STREAM' : 'READY TO PLAY'} • 320KBPS</span>
                </div>
                <h2 className="mh-track-title">{activeStream.title}</h2>
                <p className="mh-track-artist">{activeStream.artist || 'HESHAN OFC Studio'}</p>
              </div>
            </div>

            {/* Scrubber Bar */}
            <div className="mh-scrubber">
              <input
                type="range"
                min={0}
                max={duration || 100}
                value={currentTime}
                style={{ '--pct': `${progressPct}%` } as CSSProperties}
                onChange={(e) => {
                  const val = Number(e.target.value)
                  setCurrentTime(val)
                  if (audioRef.current) audioRef.current.currentTime = val
                }}
                aria-label="Seek audio"
              />
              <div className="mh-times">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Playback Mode Pills */}
            <div className="mh-mode-strip">
              <button
                type="button"
                onClick={() => setAutoNext((v) => !v)}
                className={`mh-studio-tag ${autoNext ? 'on' : ''}`}
                aria-pressed={autoNext}
              >
                <IconSkipAuto size={13} /> Auto-Next {autoNext ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setRepeatOne((v) => !v)}
                className={`mh-studio-tag ${repeatOne ? 'on' : ''}`}
                aria-pressed={repeatOne}
              >
                <IconRepeat size={13} /> Loop {repeatOne ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Transport & Download Controls */}
            <div className="mh-controls-row">
              <div className="mh-transport">
                <button
                  type="button"
                  className="mh-ctrl-btn"
                  onClick={() => playAdjacent(-1)}
                  disabled={tracks.length < 2}
                  aria-label="Previous track"
                >
                  <IconPrev size={16} />
                </button>

                <button
                  type="button"
                  className="mh-ctrl-btn mh-skip-txt"
                  onClick={() => skipSeconds(-10)}
                  title="Rewind 10s"
                >
                  -10s
                </button>

                <button
                  type="button"
                  className="mh-play-main"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <IconPause size={19} /> : <IconPlay size={19} />}
                </button>

                <button
                  type="button"
                  className="mh-ctrl-btn mh-skip-txt"
                  onClick={() => skipSeconds(10)}
                  title="Forward 10s"
                >
                  +10s
                </button>

                <button
                  type="button"
                  className="mh-ctrl-btn"
                  onClick={() => playAdjacent(1)}
                  disabled={tracks.length < 2}
                  aria-label="Next track"
                >
                  <IconNext size={16} />
                </button>
              </div>

              <a
                href={activeStream.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                download={`${activeStream.title}.mp3`}
                className="mh-dl-btn"
              >
                <IconDownload size={15} />
                <span>Download MP3</span>
              </a>
            </div>

            <audio
              ref={audioRef}
              playsInline
              preload="auto"
              src={activeStream.downloadUrl}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
              onEnded={() => {
                if (repeatOne && audioRef.current) {
                  audioRef.current.currentTime = 0
                  audioRef.current.play()
                } else if (autoNext) {
                  playAdjacent(1)
                } else {
                  setIsPlaying(false)
                }
              }}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
            />
          </section>
        )}

        {/* Track Cards Feed */}
        <section className="mh-results">
          <div className="mh-results-head">
            <h3>
              {isDefaultFeed ? (
                activeCategory === 'most_searched' ? (
                  <>
                    <IconFlame size={17} /> Most Searched on HESHAN OFC
                  </>
                ) : activeCategory === 'liked' ? (
                  <>
                    <IconHeart size={17} filled /> Your Liked Songs
                  </>
                ) : (
                  <>
                    {activeCatObj?.icon} {activeCatObj?.label || 'Trending'}
                  </>
                )
              ) : (
                `Results for "${query}"`
              )}
            </h3>
            <span className="mh-count-badge">{searching ? 'Loading...' : `${tracks.length} tracks`}</span>
          </div>

          {searching && tracks.length === 0 ? (
            <div className="mh-skeleton-grid">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="mh-skel-card">
                  <div className="mh-skel-thumb" />
                  <div className="mh-skel-line w80" />
                  <div className="mh-skel-line w50" />
                </div>
              ))}
            </div>
          ) : tracks.length === 0 && activeCategory === 'liked' ? (
            <div className="mh-empty-liked">
              <div className="mh-empty-ico">
                <IconHeart size={26} />
              </div>
              <div style={{ fontWeight: 700, color: '#f1f5f9', marginBottom: 4 }}>No liked songs yet</div>
              <div>Tap the heart button on any song card to build your personal playlist.</div>
            </div>
          ) : (
            <div className="mh-yt-grid">
              {tracks.map((track, idx) => (
                <TrackCard
                  key={track.id}
                  track={track}
                  idx={idx}
                  loading={loadingTrackId === track.id}
                  current={activeStream?.id === track.id}
                  playing={activeStream?.id === track.id && isPlaying}
                  liked={likedTracks.some((t) => t.id === track.id)}
                  fire={isDefaultFeed && activeCategory === 'most_searched' && idx < 3}
                  onPlay={playTrack}
                  onLike={toggleLike}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

const css = `
.mh-root{position:relative;min-height:100vh;overflow-x:hidden;padding:24px 16px 120px;color:#f8fafc;
  background:#05070d;font-family:'Sora',Inter,ui-sans-serif,system-ui,-apple-system,sans-serif;
  -webkit-font-smoothing:antialiased}
.mh-root button{font-family:inherit;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.mh-root svg{flex:none}
.mh-orb{position:fixed;border-radius:999px;filter:blur(105px);pointer-events:none;z-index:0;transform:translateZ(0)}
.mh-orb-red{top:-140px;left:50%;transform:translateX(-50%);width:520px;height:320px;
  background:radial-gradient(circle,rgba(239,68,68,.26),rgba(220,38,38,.06) 60%,transparent)}
.mh-orb-emerald{bottom:-160px;right:-100px;width:380px;height:380px;
  background:radial-gradient(circle,rgba(16,185,129,.14),transparent 70%)}
.mh-container{position:relative;z-index:1;max-width:650px;margin:0 auto}
.mh-sep{display:inline-block;width:3px;height:3px;border-radius:50%;background:currentColor;opacity:.45;flex:none}

.mh-hero{margin-bottom:20px;animation:mh-rise .6s cubic-bezier(.16,1,.3,1) both}
.mh-pill{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;margin-bottom:12px;
  background:rgba(15,23,42,.78);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(14px);
  font-size:10.5px;font-weight:800;letter-spacing:.07em;color:#cbd5e1}
.mh-dot{width:7px;height:7px;border-radius:50%;background:#ef4444;box-shadow:0 0 10px #ef4444;animation:mh-pulse 2s infinite}
.mh-pill-hi{color:#34d399}
.mh-title{margin:0 0 6px;font-size:35px;font-weight:800;letter-spacing:-.03em;line-height:1.1;color:#fff}
.mh-title span{background:linear-gradient(135deg,#ef4444 0%,#f97316 50%,#10b981 100%);
  -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.mh-subtitle{margin:0;font-size:13.5px;line-height:1.6;color:#94a3b8}

.mh-search-box{position:relative;z-index:30;background:linear-gradient(180deg,rgba(17,24,39,.88),rgba(9,13,22,.95));
  border:1px solid rgba(255,255,255,.1);border-radius:24px;padding:16px;
  box-shadow:0 24px 60px -15px rgba(0,0,0,.8),0 1px 0 rgba(255,255,255,.07) inset;
  backdrop-filter:blur(20px);animation:mh-rise .6s cubic-bezier(.16,1,.3,1) .08s both}
.mh-search-form{display:flex;flex-direction:column;gap:10px}
.mh-autocomplete-wrap{position:relative;z-index:40}
.mh-input-shell{position:relative;display:flex;align-items:center;height:50px;padding:0 8px 0 44px;
  border-radius:16px;background:rgba(3,7,18,.82);border:1px solid rgba(148,163,184,.18);
  transition:border-color .2s,box-shadow .25s}
.mh-input-shell:focus-within{border-color:#ef4444;box-shadow:0 0 0 4px rgba(239,68,68,.15)}
.mh-search-ico{position:absolute;left:15px;color:#64748b;pointer-events:none;transition:color .2s,transform .25s cubic-bezier(.34,1.56,.64,1)}
.mh-input-shell:focus-within .mh-search-ico{color:#ef4444;transform:scale(1.12)}
.mh-input-shell input{flex:1;min-width:0;height:100%;border:0;outline:none;background:transparent;
  color:#fff;font-size:14.5px;font-family:inherit}
.mh-input-shell input::placeholder{color:#526077}
.mh-clear{border:0;background:rgba(255,255,255,.09);color:#cbd5e1;padding:6px 12px;border-radius:10px;
  font-size:12px;font-weight:600;cursor:pointer;transition:background .15s,color .15s,transform .15s;animation:mh-pop .25s ease both}
.mh-clear:hover{background:rgba(255,255,255,.16);color:#fff}
.mh-clear:active{transform:scale(.94)}

.mh-suggest-drop{position:absolute;top:calc(100% + 6px);left:0;right:0;z-index:99;
  border-radius:16px;overflow:hidden;background:rgba(10,15,28,.98);
  border:1px solid rgba(239,68,68,.4);transform-origin:top center;
  box-shadow:0 22px 50px rgba(0,0,0,.94);backdrop-filter:blur(22px);
  animation:mh-drop .2s cubic-bezier(.16,1,.3,1) both}
.mh-suggest-item{width:100%;display:flex;align-items:center;gap:11px;padding:11px 14px;
  border:0;border-bottom:1px solid rgba(255,255,255,.05);background:transparent;
  color:#f1f5f9;font-size:13.5px;font-weight:500;text-align:left;cursor:pointer;transition:background .14s;
  animation:mh-rise .3s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--n,0)*28ms)}
.mh-suggest-item:last-child{border-bottom:0}
.mh-suggest-item:hover,.mh-suggest-item:active{background:rgba(239,68,68,.16);color:#fff}
.mh-suggest-ico{color:#64748b;transition:color .15s}
.mh-suggest-item:hover .mh-suggest-ico{color:#ef4444}
.mh-suggest-text{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mh-suggest-arrow{color:#475569;transition:transform .2s,color .2s}
.mh-suggest-item:hover .mh-suggest-arrow{transform:translate(2px,-2px);color:#f87171}

.mh-btn-primary{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:9px;height:48px;border:0;
  border-radius:16px;cursor:pointer;font-size:14.5px;font-weight:700;color:#fff;letter-spacing:.01em;
  background:linear-gradient(135deg,#ef4444 0%,#dc2626 55%,#b91c1c 100%);
  box-shadow:0 12px 28px -8px rgba(239,68,68,.65),0 1px 0 rgba(255,255,255,.22) inset;
  transition:transform .18s cubic-bezier(.2,.8,.2,1),filter .2s}
.mh-btn-primary::after{content:"";position:absolute;inset:0;transform:translateX(-120%);
  background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.28) 50%,transparent 65%);
  animation:mh-shine 4.2s ease-in-out 1.5s infinite;pointer-events:none}
.mh-btn-primary:hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.08)}
.mh-btn-primary:active:not(:disabled){transform:scale(.97)}
.mh-btn-primary:disabled{opacity:.75;cursor:not-allowed}

.mh-trending{margin-top:14px;padding-top:13px;border-top:1px solid rgba(255,255,255,.07)}
.mh-trending-label{display:block;font-size:10.5px;font-weight:800;text-transform:uppercase;
  letter-spacing:.08em;color:#64748b;margin-bottom:9px}
.mh-chips{display:flex;flex-wrap:wrap;gap:7px}
.mh-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:11px;
  background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);color:#cbd5e1;
  font-size:12px;font-weight:600;cursor:pointer;
  transition:transform .18s cubic-bezier(.2,.8,.2,1),background .2s,border-color .2s,color .2s,box-shadow .2s}
.mh-chip:hover,.mh-chip.active{background:linear-gradient(135deg,rgba(239,68,68,.24),rgba(220,38,38,.12));
  border-color:rgba(239,68,68,.55);color:#fff;box-shadow:0 4px 14px rgba(239,68,68,.2)}
.mh-chip:active{transform:scale(.95)}
.mh-chip.active svg{animation:mh-pop .45s cubic-bezier(.34,1.56,.64,1)}
.mh-chip-count{background:rgba(255,255,255,.14);padding:1px 6px;border-radius:999px;font-size:10.5px}

.mh-alert{display:flex;align-items:center;gap:9px;margin-top:14px;padding:12px 14px;border-radius:14px;
  background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);color:#fecaca;font-size:13px;
  animation:mh-rise .3s cubic-bezier(.16,1,.3,1) both}
.mh-alert svg{color:#f87171}

/* Studio Deck Player */
.mh-player{position:relative;overflow:hidden;margin-top:18px;padding:18px;border-radius:26px;
  background:linear-gradient(145deg,rgba(24,24,38,.96),rgba(9,13,22,.99));
  border:1px solid rgba(239,68,68,.42);
  box-shadow:0 26px 65px -15px rgba(0,0,0,.9),0 0 45px -15px rgba(239,68,68,.32);
  animation:mh-rise .5s cubic-bezier(.16,1,.3,1) both}
.mh-player-glow{position:absolute;top:-50px;right:-50px;width:160px;height:160px;border-radius:50%;
  background:radial-gradient(circle,rgba(239,68,68,.22),transparent 70%);pointer-events:none;opacity:.6;transition:opacity .6s}
.mh-player.playing .mh-player-glow{animation:mh-breathe 3s ease-in-out infinite}
.mh-player-top{display:flex;align-items:center;gap:14px;position:relative;z-index:1}
.mh-art-wrap{position:relative;width:68px;height:68px;border-radius:18px;flex-shrink:0;padding:2.5px;
  background:linear-gradient(135deg,#ef4444,#f97316,#10b981);transition:transform .4s cubic-bezier(.34,1.56,.64,1)}
.mh-art-wrap::after{content:"";position:absolute;inset:-4px;border-radius:21px;border:2px solid rgba(239,68,68,.55);opacity:0;pointer-events:none}
.mh-art-wrap.playing{transform:scale(1.04)}
.mh-art-wrap.playing::after{animation:mh-ring 2.2s ease-out infinite}
.mh-art{width:100%;height:100%;border-radius:15px;object-fit:cover;display:block}
.mh-art-fallback{width:100%;height:100%;border-radius:15px;background:#0f172a;display:grid;place-items:center;color:#ef4444}
.mh-meta{flex:1;min-width:0}
.mh-now-badge{display:inline-flex;align-items:center;gap:6px;font-size:10.5px;font-weight:800;
  letter-spacing:.07em;color:#34d399;margin-bottom:4px}
.mh-eq{display:inline-flex;align-items:flex-end;gap:2px;height:11px}
.mh-eq i{display:block;width:2.5px;height:11px;border-radius:2px;background:#34d399;transform-origin:bottom;transform:scaleY(.3);transition:transform .3s}
.mh-eq.on i:nth-child(1){animation:mh-eq .55s ease-in-out infinite alternate}
.mh-eq.on i:nth-child(2){animation:mh-eq .42s ease-in-out .15s infinite alternate}
.mh-eq.on i:nth-child(3){animation:mh-eq .62s ease-in-out .25s infinite alternate}
.mh-eq.on i:nth-child(4){animation:mh-eq .48s ease-in-out .1s infinite alternate}
.mh-track-title{margin:0 0 3px;font-size:16px;font-weight:800;color:#fff;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mh-track-artist{margin:0;font-size:12.5px;font-weight:600;color:#94a3b8;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

.mh-scrubber{margin-top:15px;position:relative;z-index:1}
.mh-scrubber input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:6px;border-radius:99px;
  background:linear-gradient(to right,#ef4444 var(--pct,0%),rgba(255,255,255,.14) var(--pct,0%));
  outline:none;cursor:pointer;margin:0;display:block}
.mh-scrubber input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;
  border-radius:50%;background:#fff;box-shadow:0 0 12px rgba(239,68,68,.9);cursor:pointer;transition:transform .15s}
.mh-scrubber input[type=range]::-moz-range-thumb{width:15px;height:15px;border:0;
  border-radius:50%;background:#fff;box-shadow:0 0 12px rgba(239,68,68,.9);cursor:pointer}
.mh-scrubber input[type=range]:active::-webkit-slider-thumb{transform:scale(1.25)}
.mh-scrubber input[type=range]:focus-visible{outline:2px solid #fca5a5;outline-offset:4px}
.mh-times{display:flex;justify-content:space-between;margin-top:8px;font-size:11px;font-weight:700;color:#64748b;font-variant-numeric:tabular-nums}

.mh-mode-strip{display:flex;flex-wrap:wrap;gap:6px;margin-top:11px}
.mh-studio-tag{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:9px;font-size:11px;font-weight:700;cursor:pointer;
  border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#94a3b8;
  transition:transform .15s,background .2s,border-color .2s,color .2s}
.mh-studio-tag:active{transform:scale(.95)}
.mh-studio-tag.on{background:rgba(56,189,248,.16);border-color:rgba(56,189,248,.45);color:#38bdf8}

.mh-controls-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:14px;
  padding-top:14px;border-top:1px solid rgba(255,255,255,.08)}
.mh-transport{display:flex;align-items:center;gap:6px}
.mh-ctrl-btn{width:35px;height:35px;display:grid;place-items:center;border-radius:11px;
  border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:#cbd5e1;cursor:pointer;
  transition:transform .15s,background .15s,color .15s}
.mh-ctrl-btn:hover:not(:disabled){background:rgba(255,255,255,.12);color:#fff}
.mh-ctrl-btn:active:not(:disabled){transform:scale(.9)}
.mh-ctrl-btn:disabled{opacity:.35;cursor:not-allowed}
.mh-skip-txt{font-size:10.5px;font-weight:800}
.mh-play-main{width:45px;height:45px;display:grid;place-items:center;border-radius:14px;border:0;
  background:#fff;color:#05070d;cursor:pointer;box-shadow:0 8px 22px rgba(255,255,255,.25);
  transition:transform .18s cubic-bezier(.34,1.56,.64,1)}
.mh-play-main:hover{transform:scale(1.06)}
.mh-play-main:active{transform:scale(.92)}
.mh-play-main svg{animation:mh-pop .3s cubic-bezier(.34,1.56,.64,1)}
.mh-dl-btn{display:inline-flex;align-items:center;gap:7px;height:40px;padding:0 15px;border-radius:12px;
  background:linear-gradient(135deg,#10b981,#059669);color:#fff;text-decoration:none;
  font-size:12.5px;font-weight:800;box-shadow:0 8px 22px -6px rgba(16,185,129,.65);
  transition:transform .18s,filter .2s;white-space:nowrap}
.mh-dl-btn:hover{filter:brightness(1.08);transform:translateY(-1px)}
.mh-dl-btn:hover svg{animation:mh-bob .6s ease-in-out infinite}
.mh-dl-btn:active{transform:scale(.96)}

/* Results Feed */
.mh-results{margin-top:24px}
.mh-results-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:13px;padding:0 4px}
.mh-results-head h3{display:flex;align-items:center;gap:8px;min-width:0;margin:0;font-size:15.5px;font-weight:800;color:#f8fafc;letter-spacing:-.01em}
.mh-results-head h3 svg{color:#ef4444}
.mh-count-badge{flex:none;font-size:11.5px;font-weight:700;color:#94a3b8;background:rgba(255,255,255,.06);
  padding:4px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.08)}

.mh-empty-liked{text-align:center;padding:34px 18px;background:rgba(15,23,42,.65);
  border-radius:22px;border:1px solid rgba(255,255,255,.08);color:#94a3b8;font-size:13px;line-height:1.6;
  animation:mh-rise .4s cubic-bezier(.16,1,.3,1) both}
.mh-empty-ico{display:inline-grid;place-items:center;width:54px;height:54px;margin-bottom:10px;border-radius:18px;
  color:#ef4444;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3);animation:mh-float 3s ease-in-out infinite}

.mh-yt-grid{display:grid;grid-template-columns:1fr;gap:14px}
@media(min-width:520px){.mh-yt-grid{grid-template-columns:1fr 1fr}}

.mh-yt-card{border-radius:22px;overflow:hidden;background:rgba(15,23,42,.84);
  border:1px solid rgba(255,255,255,.08);cursor:pointer;
  content-visibility:auto;contain-intrinsic-size:auto 260px;
  box-shadow:0 14px 35px -12px rgba(0,0,0,.7);
  transition:transform .25s cubic-bezier(.16,1,.3,1),border-color .2s,box-shadow .25s;
  animation:mh-rise .5s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--n,0)*45ms)}
.mh-yt-card:hover{transform:translateY(-3px);border-color:rgba(239,68,68,.45);
  box-shadow:0 20px 45px -12px rgba(239,68,68,.25)}
.mh-yt-card:active{transform:scale(.985)}
.mh-yt-card.active{border-color:#ef4444;box-shadow:0 0 0 1px #ef4444,0 18px 42px -10px rgba(239,68,68,.4)}

.mh-yt-media{position:relative;width:100%;aspect-ratio:16/9;background:#0b1120;overflow:hidden}
.mh-yt-img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .45s cubic-bezier(.16,1,.3,1)}
.mh-yt-card:hover .mh-yt-img{transform:scale(1.05)}
.mh-yt-fallback{width:100%;height:100%;display:grid;place-items:center;color:#475569;
  background:linear-gradient(135deg,#0f172a,#1e293b)}
.mh-yt-shade{position:absolute;inset:0;background:linear-gradient(to top,rgba(5,7,13,.85) 0%,rgba(5,7,13,.15) 55%,transparent 100%)}

.mh-yt-rank{position:absolute;top:10px;left:10px;display:inline-flex;align-items:center;gap:3px;padding:4px 9px;border-radius:9px;
  background:rgba(5,7,13,.8);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.14);
  font-size:11px;font-weight:800;color:#fff}
.mh-yt-rank svg{color:#fb923c}
.mh-like-btn{position:absolute;top:10px;right:10px;width:32px;height:32px;border-radius:50%;
  border:1px solid rgba(255,255,255,.18);background:rgba(5,7,13,.75);backdrop-filter:blur(6px);
  color:#e2e8f0;display:grid;place-items:center;cursor:pointer;
  transition:transform .2s cubic-bezier(.34,1.56,.64,1),background .2s,border-color .2s,color .2s}
.mh-like-btn:hover{transform:scale(1.12)}
.mh-like-btn:active{transform:scale(.88)}
.mh-like-btn.liked{background:rgba(239,68,68,.92);border-color:#fca5a5;color:#fff}
.mh-like-btn.liked svg{animation:mh-pop .45s cubic-bezier(.34,1.56,.64,1)}
.mh-yt-dur{position:absolute;bottom:10px;right:10px;padding:3px 8px;border-radius:8px;
  background:rgba(5,7,13,.86);font-size:11px;font-weight:700;color:#f8fafc;font-variant-numeric:tabular-nums}
.mh-yt-play{position:absolute;bottom:10px;left:10px;width:40px;height:40px;border-radius:50%;border:0;
  display:grid;place-items:center;background:#ef4444;color:#fff;cursor:pointer;
  box-shadow:0 6px 20px rgba(239,68,68,.7);transition:transform .2s cubic-bezier(.34,1.56,.64,1),background .25s,box-shadow .25s}
.mh-yt-card:hover .mh-yt-play{transform:scale(1.08)}
.mh-yt-play.on{background:#10b981;box-shadow:0 6px 20px rgba(16,185,129,.7)}
.mh-yt-play svg{animation:mh-pop .3s cubic-bezier(.34,1.56,.64,1)}

.mh-yt-body{display:flex;align-items:flex-start;gap:11px;padding:12px 13px 14px}
.mh-yt-avatar{width:36px;height:36px;border-radius:50%;overflow:hidden;flex-shrink:0;
  background:#1e293b;border:1px solid rgba(255,255,255,.12);display:grid;place-items:center;color:#94a3b8}
.mh-yt-avatar img{width:100%;height:100%;object-fit:cover}
.mh-yt-text{flex:1;min-width:0}
.mh-yt-title{margin:0 0 4px;font-size:14px;font-weight:700;line-height:1.35;color:#f8fafc;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mh-yt-artist{display:flex;align-items:center;gap:5px;font-size:12px;font-weight:600;color:#cbd5e1}
.mh-yt-artist span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mh-yt-stats{display:flex;align-items:center;gap:7px;margin-top:4px;font-size:11.5px;color:#94a3b8}
.mh-yt-hq{color:#34d399;font-weight:700}

.mh-skeleton-grid{display:grid;grid-template-columns:1fr;gap:14px}
@media(min-width:520px){.mh-skeleton-grid{grid-template-columns:1fr 1fr}}
.mh-skel-card{border-radius:22px;padding-bottom:14px;background:rgba(15,23,42,.6);border:1px solid rgba(255,255,255,.06);overflow:hidden}
.mh-skel-thumb{width:100%;aspect-ratio:16/9;background:linear-gradient(90deg,#0f172a 25%,#1e293b 50%,#0f172a 75%);
  background-size:200% 100%;animation:mh-shimmer 1.4s infinite}
.mh-skel-line{height:12px;border-radius:6px;margin:10px 13px 0;background:linear-gradient(90deg,#1e293b 25%,#273449 50%,#1e293b 75%);
  background-size:200% 100%;animation:mh-shimmer 1.4s infinite}
.mh-skel-line.w80{width:78%}
.mh-skel-line.w50{width:48%}

.mh-spinner{width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.3);
  border-top-color:#fff;animation:mh-rot .7s linear infinite}
.mh-spinner.sm{width:14px;height:14px}

.mh-root button:focus-visible,.mh-root a:focus-visible{outline:2px solid #fca5a5;outline-offset:2px}

@keyframes mh-rot{to{transform:rotate(360deg)}}
@keyframes mh-eq{from{transform:scaleY(.3)}to{transform:scaleY(1)}}
@keyframes mh-pulse{50%{opacity:.4;transform:scale(1.3)}}
@keyframes mh-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
@keyframes mh-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes mh-drop{from{opacity:0;transform:translateY(-6px) scaleY(.96)}to{opacity:1;transform:none}}
@keyframes mh-pop{0%{transform:scale(.55);opacity:.4}60%{transform:scale(1.18)}100%{transform:scale(1);opacity:1}}
@keyframes mh-shine{0%,60%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
@keyframes mh-ring{0%{opacity:.7;transform:scale(.96)}100%{opacity:0;transform:scale(1.25)}}
@keyframes mh-breathe{0%,100%{opacity:.5;transform:scale(1)}50%{opacity:1;transform:scale(1.15)}}
@keyframes mh-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes mh-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(2px)}}

@media (prefers-reduced-motion:reduce){
  .mh-root *,.mh-root *::before,.mh-root *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
}
`
