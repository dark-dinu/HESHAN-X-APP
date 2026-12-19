'use client'
import { useCallback, useEffect, useMemo, useState, type FormEvent, type MouseEvent } from 'react'

type ImageItem = {
  id: string
  title: string
  url: string
  thumb: string
  source?: string
}

type Tab = 'search' | 'saved'

type Shelves = {
  trending: ImageItem[]
  cyberpunk: ImageItem[]
  cars: ImageItem[]
  anime: ImageItem[]
}

const LS_SAVED_IMG = 'heshan_saved_images_v1'

const TRENDING_TAGS = [
  '4K Wallpaper',
  'Cyberpunk',
  'Anime 4K',
  'Supercars',
  'Dark Aesthetic',
  'Nature HD',
  'Neon City',
  'Cat',
]

const SHELF_META: { key: keyof Shelves; title: string; query: string }[] = [
  { key: 'trending', title: 'Trending 4K Wallpapers', query: '4K Wallpaper Dark' },
  { key: 'cyberpunk', title: 'Cyberpunk & Neon Art', query: 'Cyberpunk Dark Aesthetic' },
  { key: 'cars', title: 'Supercars & Bikes', query: 'Supercar Dark 4K' },
  { key: 'anime', title: 'Anime 4K Gallery', query: 'Anime 4K Wallpaper' },
]

const readSaved = (): ImageItem[] => {
  try {
    const raw = localStorage.getItem(LS_SAVED_IMG)
    return raw ? (JSON.parse(raw) as ImageItem[]) : []
  } catch {
    return []
  }
}

const writeSaved = (items: ImageItem[]) => {
  try {
    localStorage.setItem(LS_SAVED_IMG, JSON.stringify(items))
  } catch {}
}

export default function ImagesHubPage() {
  const [tab, setTab] = useState<Tab>('search')
  const [query, setQuery] = useState('')
  const [activeQueryLabel, setActiveQueryLabel] = useState('')
  const [images, setImages] = useState<ImageItem[]>([])
  const [shelves, setShelves] = useState<Shelves | null>(null)
  const [saved, setSaved] = useState<ImageItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<ImageItem | null>(null)
  const [imgFit, setImgFit] = useState<'contain' | 'cover'>('contain')
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const savedSet = useMemo(() => new Set(saved.map((x) => x.url)), [saved])

  // Flat list used for Prev/Next navigation inside modal
  const activeList = useMemo(() => {
    if (tab === 'saved') return saved
    if (images.length > 0) return images
    if (!shelves) return []
    return [...shelves.trending, ...shelves.cyberpunk, ...shelves.cars, ...shelves.anime]
  }, [tab, saved, images, shelves])

  useEffect(() => {
    setSaved(readSaved())

    // Auto-load curated shelves on first open
    Promise.allSettled(
      SHELF_META.map((s) =>
        fetch(`/api/images?action=search&q=${encodeURIComponent(s.query)}`, { cache: 'no-store' })
          .then((r) => r.json())
          .then((d) => ({ key: s.key, list: Array.isArray(d?.images) ? (d.images as ImageItem[]) : [] }))
      )
    ).then((res) => {
      const next: Shelves = { trending: [], cyberpunk: [], cars: [], anime: [] }
      for (const r of res) {
        if (r.status === 'fulfilled') {
          next[r.value.key] = r.value.list.slice(0, 8)
        }
      }
      setShelves(next)
    })
  }, [])

  // Keyboard navigation for preview modal
  useEffect(() => {
    if (!preview) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreview(null)
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const idx = activeList.findIndex((x) => x.url === preview.url)
        if (idx === -1 || activeList.length < 2) return
        const nextIdx =
          e.key === 'ArrowRight'
            ? (idx + 1) % activeList.length
            : (idx - 1 + activeList.length) % activeList.length
        setPreview(activeList[nextIdx])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [preview, activeList])

  const handleSearch = async (e?: FormEvent, customQ?: string) => {
    if (e) e.preventDefault()
    const q = (customQ !== undefined ? customQ : query).trim()
    if (!q) return

    setTab('search')
    setActiveQueryLabel(q)
    setLoading(true)
    setError('')
    setPreview(null)

    try {
      const res = await fetch(`/api/images?action=search&q=${encodeURIComponent(q)}`, {
        cache: 'no-store',
      })
      const json = await res.json()
      if (!res.ok || !json?.ok) {
        setError(json?.error || 'Failed to search images.')
        setImages([])
      } else {
        const list = Array.isArray(json.images) ? json.images : []
        setImages(list)
        if (list.length === 0) {
          setError('No images found. Try another keyword.')
        }
      }
    } catch {
      setError('Network error while searching images.')
    } finally {
      setLoading(false)
    }
  }

  const clearToExplore = () => {
    setQuery('')
    setActiveQueryLabel('')
    setImages([])
    setError('')
    setTab('search')
  }

  const toggleSave = useCallback((e: MouseEvent, item: ImageItem) => {
    e.stopPropagation()
    setSaved((prev) => {
      const exists = prev.some((x) => x.url === item.url)
      const next = exists ? prev.filter((x) => x.url !== item.url) : [item, ...prev]
      writeSaved(next)
      return next
    })
  }, [])

  const downloadImage = (e: MouseEvent | undefined, item: ImageItem) => {
    e?.stopPropagation()
    setDownloadingId(item.id)
    const dlUrl = `/api/images?action=download&url=${encodeURIComponent(
      item.url
    )}&name=${encodeURIComponent(item.title || 'heshan-ofc-hd')}`

    const a = document.createElement('a')
    a.href = dlUrl
    a.download = ''
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)

    setTimeout(() => setDownloadingId(null), 1200)
  }

  const copyLink = async (item: ImageItem) => {
    try {
      await navigator.clipboard.writeText(item.url)
      setCopiedId(item.id)
      setTimeout(() => setCopiedId(null), 1500)
    } catch {}
  }

  const stepPreview = (dir: 1 | -1) => {
    if (!preview || activeList.length < 2) return
    const idx = activeList.findIndex((x) => x.url === preview.url)
    if (idx === -1) return
    const nextIdx = (idx + dir + activeList.length) % activeList.length
    setPreview(activeList[nextIdx])
  }

  const renderCard = (item: ImageItem) => {
    const isSaved = savedSet.has(item.url)
    return (
      <div key={item.id + item.url} className="im-card" onClick={() => setPreview(item)}>
        <div className="im-img-wrap">
          <img
            src={item.thumb || item.url}
            alt={item.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
          />
          <span className="im-hd-tag">{item.source ? item.source.toUpperCase() : 'HD'}</span>
          <button
            type="button"
            className={`im-heart${isSaved ? ' on' : ''}`}
            onClick={(e) => toggleSave(e, item)}
            aria-label="Save image"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill={isSaved ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="2.4"
            >
              <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11Z" />
            </svg>
          </button>
        </div>

        <div className="im-card-foot">
          <span className="im-name">{item.title || 'HD Wallpaper'}</span>
          <button
            type="button"
            className="im-dl-icon"
            onClick={(e) => downloadImage(e, item)}
            title="Download HD"
          >
            {downloadingId === item.id ? (
              '✓'
            ) : (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
              </svg>
            )}
          </button>
        </div>
      </div>
    )
  }

  return (
    <main className="im-root">
      <style>{css}</style>

      <div className="im-wrap">
        <header className="im-top">
          <div className="im-badge">
            <span className="im-dot" />
            <span>HESHAN OFC STUDIO</span>
            <i className="im-sep" />
            <span className="im-hi">4K &amp; HD GALLERY</span>
          </div>
          <h1 className="im-title">
            Image <span>Search</span>
          </h1>
          <p className="im-sub">
            Search HD photos, 4K wallpapers &amp; aesthetic art • Save favorites • Direct download
          </p>

          <form onSubmit={(e) => handleSearch(e)} className="im-search">
            <svg className="im-sico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search HD images (e.g. Cyberpunk, 4K Car, Anime)..."
              enterKeyHint="search"
            />
            {(query || activeQueryLabel) && (
              <button
                type="button"
                className="im-clear"
                onClick={clearToExplore}
                aria-label="Clear"
              >
                ✕
              </button>
            )}
            <button type="submit" disabled={loading || !query.trim()} className="im-go">
              {loading ? '...' : 'Search'}
            </button>
          </form>

          <nav className="im-tabs">
            <button
              type="button"
              className={tab === 'search' ? 'on' : ''}
              onClick={() => {
                setTab('search')
                setError('')
              }}
            >
              Explore {images.length > 0 && <em>{images.length}</em>}
            </button>
            <button
              type="button"
              className={tab === 'saved' ? 'on' : ''}
              onClick={() => {
                setTab('saved')
                setError('')
              }}
            >
              ♥ Saved {saved.length > 0 && <em>{saved.length}</em>}
            </button>
          </nav>

          <div className="im-chips">
            {TRENDING_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className="im-chip"
                onClick={() => {
                  setQuery(tag)
                  handleSearch(undefined, tag)
                }}
              >
                {tag}
              </button>
            ))}
          </div>
        </header>

        {error && <div className="im-err">{error}</div>}

        {loading && tab === 'search' && (
          <div className="im-grid">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="im-skel" />
            ))}
          </div>
        )}

        {/* Saved Tab */}
        {!loading && tab === 'saved' && (
          saved.length > 0 ? (
            <section className="im-sec">
              <div className="im-sec-head">
                <h2>Saved Favorites ({saved.length})</h2>
              </div>
              <div className="im-grid">{saved.map(renderCard)}</div>
            </section>
          ) : (
            <div className="im-empty">
              <div className="im-empty-ico">♥</div>
              <p>Tap the heart icon on any image to save it here.</p>
            </div>
          )
        )}

        {/* Search Results View */}
        {!loading && tab === 'search' && images.length > 0 && (
          <section className="im-sec">
            <div className="im-sec-head">
              <h2>Results for “{activeQueryLabel || query}” ({images.length})</h2>
              <button type="button" className="im-seeall" onClick={clearToExplore}>
                ← Explore
              </button>
            </div>
            <div className="im-grid">{images.map(renderCard)}</div>
          </section>
        )}

        {/* Auto-Loaded Shelves (Default Explore View) */}
        {!loading && tab === 'search' && images.length === 0 && !error && (
          SHELF_META.map((shelf) => {
            const list = shelves?.[shelf.key]
            return (
              <section key={shelf.key} className="im-sec">
                <div className="im-sec-head">
                  <h2>{shelf.title}</h2>
                  <button
                    type="button"
                    className="im-seeall"
                    onClick={() => {
                      setQuery(shelf.query)
                      handleSearch(undefined, shelf.query)
                    }}
                  >
                    See All →
                  </button>
                </div>
                {list ? (
                  list.length > 0 ? (
                    <div className="im-grid">{list.map(renderCard)}</div>
                  ) : null
                ) : (
                  <div className="im-grid">
                    {[1, 2, 3, 4].map((n) => (
                      <div key={n} className="im-skel" />
                    ))}
                  </div>
                )}
              </section>
            )
          })
        )}
      </div>

      {/* Full-Screen HD Image Preview Modal */}
      {preview && (
        <div className="im-modal" role="dialog" aria-modal="true" onClick={() => setPreview(null)}>
          <div className="im-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="im-modal-top">
              <span className="im-mtitle">{preview.title || 'HD Image'}</span>
              <div className="im-mtop-acts">
                <button
                  type="button"
                  className="im-icon-btn"
                  onClick={() => setImgFit((v) => (v === 'contain' ? 'cover' : 'contain'))}
                  title="Toggle Zoom / Fit"
                >
                  {imgFit === 'contain' ? 'Zoom' : 'Fit'}
                </button>
                <button
                  type="button"
                  className={`im-heart static${savedSet.has(preview.url) ? ' on' : ''}`}
                  onClick={(e) => toggleSave(e, preview)}
                  aria-label="Save"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill={savedSet.has(preview.url) ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth="2.4"
                  >
                    <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11Z" />
                  </svg>
                </button>
                <button type="button" className="im-close-btn" onClick={() => setPreview(null)}>
                  ✕
                </button>
              </div>
            </div>

            <div className="im-modal-stage">
              {activeList.length > 1 && (
                <button
                  type="button"
                  className="im-nav prev"
                  onClick={() => stepPreview(-1)}
                  aria-label="Previous"
                >
                  ‹
                </button>
              )}
              <img
                src={preview.url}
                alt={preview.title}
                referrerPolicy="no-referrer"
                className="im-modal-img"
                style={{ objectFit: imgFit }}
              />
              {activeList.length > 1 && (
                <button
                  type="button"
                  className="im-nav next"
                  onClick={() => stepPreview(1)}
                  aria-label="Next"
                >
                  ›
                </button>
              )}
            </div>

            <div className="im-modal-foot">
              <button
                type="button"
                className="im-modal-copy"
                onClick={() => copyLink(preview)}
              >
                {copiedId === preview.id ? '✓ Copied Link' : 'Copy Link'}
              </button>
              <button
                type="button"
                className="im-modal-dl"
                onClick={(e) => downloadImage(e, preview)}
              >
                {downloadingId === preview.id ? 'Saving Image...' : 'Download HD ↓'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

const css = `
.im-root{min-height:100vh;padding:12px 14px 100px;color:#f8fafc;
  background:radial-gradient(circle at 50% 0%,rgba(220,38,38,.18),transparent 45%),#05070d;
  font-family:Inter,system-ui,-apple-system,sans-serif}
.im-wrap{max-width:1020px;margin:0 auto}

.im-top{padding:18px 16px 16px;border-radius:24px;
  background:linear-gradient(180deg,rgba(26,18,24,.78),rgba(10,12,20,.72));
  border:1px solid rgba(255,255,255,.08);
  box-shadow:0 20px 50px -20px rgba(0,0,0,.78);backdrop-filter:blur(16px)}
.im-badge{display:inline-flex;align-items:center;gap:8px;padding:5px 12px;border-radius:999px;margin-bottom:10px;
  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);
  font-size:10px;font-weight:800;letter-spacing:.08em;color:#cbd5e1}
.im-dot{width:6px;height:6px;border-radius:50%;background:#ef4444;box-shadow:0 0 8px #ef4444}
.im-sep{width:3px;height:3px;border-radius:50%;background:#64748b}
.im-hi{color:#fca5a5}
.im-title{margin:0 0 4px;font-size:28px;font-weight:900;letter-spacing:-.025em}
.im-title span{background:linear-gradient(95deg,#ef4444,#f97316);-webkit-background-clip:text;background-clip:text;color:transparent}
.im-sub{margin:0 0 14px;font-size:13px;color:#94a3b8}

.im-search{display:flex;align-items:center;gap:8px;padding:0 6px 0 14px;height:50px;border-radius:16px;
  background:rgba(4,7,15,.9);border:1px solid rgba(255,255,255,.13)}
.im-search:focus-within{border-color:rgba(239,68,68,.65);box-shadow:0 0 0 3px rgba(239,68,68,.15)}
.im-sico{color:#64748b;flex:none}
.im-search input{flex:1;min-width:0;height:100%;border:0;background:none;color:#fff;font-size:14px;outline:0}
.im-clear{width:28px;height:28px;border-radius:8px;border:0;background:rgba(255,255,255,.08);
  color:#cbd5e1;font-size:12px;cursor:pointer}
.im-go{height:38px;padding:0 16px;border:0;border-radius:11px;
  background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;font:700 13px inherit;cursor:pointer}
.im-go:disabled{opacity:.5;cursor:not-allowed}

.im-tabs{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:12px;padding:4px;
  border-radius:14px;background:rgba(4,7,15,.72);border:1px solid rgba(255,255,255,.08)}
.im-tabs button{height:38px;border:0;border-radius:10px;background:none;color:#94a3b8;
  font:700 12.5px inherit;cursor:pointer}
.im-tabs button.on{background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff}
.im-tabs em{font-style:normal;margin-left:4px;padding:1px 6px;border-radius:999px;
  background:rgba(255,255,255,.2);font-size:10px}

.im-chips{display:flex;gap:7px;overflow-x:auto;padding-top:12px;scrollbar-width:none}
.im-chips::-webkit-scrollbar{display:none}
.im-chip{padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.09);white-space:nowrap;
  background:rgba(255,255,255,.04);color:#cbd5e1;font:600 11.5px inherit;cursor:pointer;transition:.2s}
.im-chip:hover{border-color:rgba(239,68,68,.5);background:rgba(239,68,68,.12);color:#fff}

.im-err{margin-top:14px;padding:11px 14px;border-radius:12px;font-size:12.5px;
  background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.35);color:#fecaca}

.im-sec{margin-top:24px}
.im-sec-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.im-sec-head h2{margin:0;font-size:17px;font-weight:800;letter-spacing:-.01em}
.im-seeall{padding:5px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.1);
  background:rgba(255,255,255,.05);color:#fca5a5;font:700 11.5px inherit;cursor:pointer;white-space:nowrap}
.im-seeall:hover{background:rgba(239,68,68,.16);border-color:rgba(239,68,68,.4)}

.im-empty{margin-top:26px;padding:40px 20px;border-radius:20px;text-align:center;
  background:rgba(15,23,42,.55);border:1px dashed rgba(255,255,255,.12);color:#94a3b8}
.im-empty-ico{font-size:32px;margin-bottom:8px}
.im-empty p{margin:0;font-size:13.5px}

.im-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
@media(min-width:560px){.im-grid{grid-template-columns:repeat(3,1fr)}}
@media(min-width:860px){.im-grid{grid-template-columns:repeat(4,1fr)}}

.im-skel{height:195px;border-radius:16px;
  background:linear-gradient(90deg,rgba(255,255,255,.04) 25%,rgba(239,68,68,.1) 50%,rgba(255,255,255,.04) 75%);
  background-size:200% 100%;animation:imShimmer 1.3s infinite}
@keyframes imShimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}

.im-card{border-radius:16px;overflow:hidden;background:rgba(15,23,42,.85);
  border:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;cursor:pointer;
  transition:transform .2s,border-color .2s}
.im-card:hover{transform:translateY(-3px);border-color:rgba(239,68,68,.45)}
.im-img-wrap{position:relative;aspect-ratio:1/1;background:#0f172a;overflow:hidden}
.im-img-wrap img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .25s ease}
.im-card:hover .im-img-wrap img{transform:scale(1.05)}
.im-hd-tag{position:absolute;top:8px;left:8px;padding:2px 6px;border-radius:6px;
  background:rgba(2,6,23,.82);border:1px solid rgba(255,255,255,.15);color:#fff;font-size:9px;font-weight:800}

.im-heart{position:absolute;top:8px;right:8px;width:28px;height:28px;border-radius:50%;border:0;
  display:grid;place-items:center;background:rgba(2,6,23,.72);color:#cbd5e1;cursor:pointer}
.im-heart.on{color:#ff4d6d;background:rgba(255,77,109,.2)}
.im-heart.static{position:static;width:32px;height:32px;background:rgba(255,255,255,.09)}

.im-card-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:8px 10px}
.im-name{font-size:11.5px;font-weight:600;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.im-dl-icon{width:30px;height:30px;border-radius:9px;border:0;flex-shrink:0;
  background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff;display:grid;place-items:center;
  font-size:12px;font-weight:800;cursor:pointer}

.im-modal{position:fixed;inset:0;z-index:9999;background:rgba(2,6,23,.92);backdrop-filter:blur(14px);
  display:grid;place-items:center;padding:14px}
.im-modal-box{width:100%;max-width:560px;background:#0b1020;border:1px solid rgba(255,255,255,.12);
  border-radius:22px;padding:12px;display:flex;flex-direction:column;gap:10px;
  box-shadow:0 30px 70px rgba(0,0,0,.85)}
.im-modal-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
.im-mtitle{font-size:13px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.im-mtop-acts{display:flex;align-items:center;gap:6px;flex:none}
.im-icon-btn{height:32px;padding:0 10px;border-radius:999px;border:1px solid rgba(255,255,255,.12);
  background:rgba(255,255,255,.07);color:#e2e8f0;font:700 11px inherit;cursor:pointer}
.im-close-btn{width:32px;height:32px;border-radius:50%;border:0;background:rgba(255,255,255,.1);
  color:#fff;cursor:pointer;flex-shrink:0}

.im-modal-stage{position:relative;border-radius:16px;overflow:hidden;background:#020617;
  display:grid;place-items:center;height:58vh;max-height:520px}
.im-modal-img{width:100%;height:100%;display:block}
.im-nav{position:absolute;top:50%;transform:translateY(-50%);width:36px;height:36px;border-radius:50%;
  border:0;background:rgba(2,6,23,.65);color:#fff;font-size:24px;line-height:1;
  display:grid;place-items:center;cursor:pointer;backdrop-filter:blur(6px)}
.im-nav.prev{left:8px}.im-nav.next{right:8px}

.im-modal-foot{display:grid;grid-template-columns:1fr 1.6fr;gap:8px}
.im-modal-copy{height:44px;border-radius:13px;border:1px solid rgba(255,255,255,.12);
  background:rgba(255,255,255,.06);color:#f8fafc;font:700 13px inherit;cursor:pointer}
.im-modal-dl{height:44px;border:0;border-radius:13px;
  background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;font:700 13.5px inherit;cursor:pointer}
`
