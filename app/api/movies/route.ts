import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const API_BASE = 'https://api.chaminduransika.com/api/v1'
const API_KEY =
  process.env.CHAMA_API_KEY || 'chama_api_9c55e3c6d014abbdf65054f9046a920b'

type UnifiedItem = {
  title: string
  link: string
  image: string
  year?: string
  rating?: string
  quality?: string
  type: 'movie' | 'tv'
  source: 'cinesubz' | 'sinhalasub' | 'upasirasi' | 'imdb'
}

type UnifiedLink = {
  label: string
  quality: string
  size: string
  url: string
  directUrl?: string
  server?: string
  isSub?: boolean
  isStream?: boolean
}

async function getJson(url: string) {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error(`API HTTP ${res.status}`)
  return await res.json()
}

function normCinesubz(raw: any): UnifiedItem[] {
  const list = Array.isArray(raw?.data) ? raw.data : []
  return list
    .map((x: any) => ({
      title: String(x?.title || 'Untitled'),
      link: String(x?.link || x?.url || ''),
      image: String(x?.image || x?.poster || ''),
      year: x?.year ? String(x.year) : '',
      rating: x?.rating && x.rating !== 'N/A' ? String(x.rating) : '',
      quality: x?.quality ? String(x.quality) : 'WEB-DL',
      type: String(x?.type || '').toLowerCase().includes('tv') || String(x?.link || '').includes('/tvshows/') ? 'tv' : 'movie',
      source: 'cinesubz' as const,
    }))
    .filter((x: UnifiedItem) => x.link)
}

function normSinhalasub(raw: any): UnifiedItem[] {
  const list = Array.isArray(raw?.data) ? raw.data : []
  return list
    .map((x: any) => ({
      title: String(x?.title || 'Untitled'),
      link: String(x?.link || x?.url || ''),
      image: String(x?.image || x?.poster || ''),
      year: x?.year ? String(x.year) : '',
      rating: x?.rating && x.rating !== 'N/A' ? String(x.rating) : '',
      quality: x?.quality ? String(x.quality) : 'HD',
      type: String(x?.type || '').toLowerCase().includes('tv') || String(x?.link || '').includes('/tvshows/') ? 'tv' : 'movie',
      source: 'sinhalasub' as const,
    }))
    .filter((x: UnifiedItem) => x.link)
}

function normUpasirasi(raw: any): UnifiedItem[] {
  const list = Array.isArray(raw?.data) ? raw.data : []
  return list
    .map((x: any) => ({
      title: String(x?.title || 'Untitled'),
      link: String(x?.link || x?.url || ''),
      image: String(x?.image || x?.poster || ''),
      year: x?.year ? String(x.year) : '',
      rating: x?.rating && x.rating !== 'N/A' ? String(x.rating) : '',
      quality: x?.quality_badge || x?.quality || 'HD',
      type: String(x?.type || '').toLowerCase().includes('tv') || String(x?.link || '').includes('/tv/') ? 'tv' : 'movie',
      source: 'upasirasi' as const,
    }))
    .filter((x: UnifiedItem) => x.link)
}

function dedupeAndSort(items: UnifiedItem[], query?: string): UnifiedItem[] {
  const seen = new Set<string>()
  const out: UnifiedItem[] = []
  for (const it of items) {
    const k = it.link.replace(/\/$/, '').toLowerCase()
    if (seen.has(k)) continue
    seen.add(k)
    out.push(it)
  }

  if (query) {
    const q = query.toLowerCase().trim()
    const words = q.split(/\s+/).filter(Boolean)
    out.sort((a, b) => {
      const score = (title: string) => {
        const t = title.toLowerCase()
        let s = 0
        if (t === q) s += 100
        if (t.startsWith(q)) s += 50
        if (t.includes(q)) s += 30
        for (const w of words) if (t.includes(w)) s += 10
        return s
      }
      return score(b.title) - score(a.title)
    })
  }
  return out
}

function detectSource(url: string): 'cinesubz' | 'sinhalasub' | 'upasirasi' | 'kmmovies' {
  const u = url.toLowerCase()
  if (u.includes('cinesubz')) return 'cinesubz'
  if (u.includes('sinhalasub')) return 'sinhalasub'
  if (u.includes('upasirasi')) return 'upasirasi'
  if (u.includes('kmmovies')) return 'kmmovies'
  return 'cinesubz'
}

// Check if a URL can be played directly in HTML5 <video> or converted to direct stream
function isDirectVideoUrl(url: string) {
  const u = url.toLowerCase()
  return (
    /\.(mp4|mkv|webm|m3u8)(\?|$)/i.test(u) ||
    u.includes('pixeldrain.com/api/file/') ||
    u.includes('online.php?file=')
  )
}

function toDirectDownloadUrl(url: string, filename: string) {
  return `/api/movies?action=download&url=${encodeURIComponent(url)}&name=${encodeURIComponent(filename)}`
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const action = searchParams.get('action') || 'home'
    const q = (searchParams.get('q') || '').trim()
    const sourceParam = searchParams.get('source') || ''
    const season = searchParams.get('season') || '1'
    const episode = searchParams.get('episode') || '1'

    /* ---------------- DIRECT FILE DOWNLOAD PROXY ---------------- */
    if (action === 'download') {
      const target = searchParams.get('url') || ''
      const name = (searchParams.get('name') || 'heshan-movie.mp4').replace(/[^\w\s.-]/g, '')
      if (!target || !/^https?:\/\//i.test(target)) {
        return NextResponse.json({ error: 'Invalid download URL' }, { status: 400 })
      }
      // Redirect external HTML landing pages directly so browser handles them cleanly
      if (!isDirectVideoUrl(target) && !target.includes('subtitle-download') && !target.includes('/subtitles/')) {
        return NextResponse.redirect(target)
      }
      const upstream = await fetch(target, { headers: { 'User-Agent': 'Mozilla/5.0' } })
      if (!upstream.ok || !upstream.body) {
        return NextResponse.redirect(target)
      }
      const headers = new Headers()
      headers.set('Content-Type', upstream.headers.get('content-type') || 'application/octet-stream')
      headers.set('Content-Disposition', `attachment; filename="${name}"`)
      const len = upstream.headers.get('content-length')
      if (len) headers.set('Content-Length', len)
      return new NextResponse(upstream.body, { status: 200, headers })
    }

    /* ---------------- HOME SHELVES (parallel, more movies) ---------------- */
    if (action === 'home') {
      const [latestR, siR, taR, enR, actionR] = await Promise.allSettled([
        getJson(`${API_BASE}/subtitles/upasirasi/latest?page=1&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/cinesubz/search?q=${encodeURIComponent('Sinhala')}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/cinesubz/search?q=${encodeURIComponent('Tamil')}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/cinesubz/search?q=${encodeURIComponent('Avengers')}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/sinhalasub/search?q=${encodeURIComponent('2025')}&api_key=${API_KEY}`),
      ])

      return NextResponse.json({
        ok: true,
        shelves: {
          latest: latestR.status === 'fulfilled' ? normUpasirasi(latestR.value).slice(0, 24) : [],
          sinhala: siR.status === 'fulfilled' ? normCinesubz(siR.value).slice(0, 16) : [],
          tamil: taR.status === 'fulfilled' ? normCinesubz(taR.value).slice(0, 16) : [],
          english: enR.status === 'fulfilled' ? normCinesubz(enR.value).slice(0, 16) : [],
          trending: actionR.status === 'fulfilled' ? normSinhalasub(actionR.value).slice(0, 16) : [],
        },
      })
    }

    /* ---------------- UNIFIED SMART SEARCH ---------------- */
    if (action === 'search' || action === 'tv-search') {
      if (!q) return NextResponse.json({ ok: true, results: [] })
      const enc = encodeURIComponent(q)

      if (action === 'tv-search') {
        const [csR, ssR, upR] = await Promise.allSettled([
          getJson(`${API_BASE}/movies/cinesubz/search?q=${enc}&api_key=${API_KEY}`),
          getJson(`${API_BASE}/movies/sinhalasub/tv/search?q=${enc}&api_key=${API_KEY}`),
          getJson(`${API_BASE}/subtitles/upasirasi/search?q=${enc}&api_key=${API_KEY}`),
        ])
        const all: UnifiedItem[] = []
        if (csR.status === 'fulfilled') all.push(...normCinesubz(csR.value).filter((x) => x.type === 'tv'))
        if (ssR.status === 'fulfilled') all.push(...normSinhalasub(ssR.value))
        if (upR.status === 'fulfilled') all.push(...normUpasirasi(upR.value).filter((x) => x.type === 'tv'))
        return NextResponse.json({ ok: true, results: dedupeAndSort(all, q) })
      }

      const [csR, ssR, upR] = await Promise.allSettled([
        getJson(`${API_BASE}/movies/cinesubz/search?q=${enc}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/sinhalasub/search?q=${enc}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/subtitles/upasirasi/search?q=${enc}&api_key=${API_KEY}`),
      ])
      const all: UnifiedItem[] = []
      if (csR.status === 'fulfilled') all.push(...normCinesubz(csR.value))
      if (ssR.status === 'fulfilled') all.push(...normSinhalasub(ssR.value))
      if (upR.status === 'fulfilled') all.push(...normUpasirasi(upR.value))
      return NextResponse.json({ ok: true, results: dedupeAndSort(all, q) })
    }

    /* ---------------- DETAILS (Movie / TV) ---------------- */
    if (action === 'details') {
      if (!q) return NextResponse.json({ error: 'URL required' }, { status: 400 })
      const src = sourceParam || detectSource(q)
      const enc = encodeURIComponent(q)
      const isTvUrl = /\/(tv|tvshows)\//i.test(q)

      if (src === 'upasirasi') {
        const epPath = isTvUrl ? 'tv/info' : 'infodl'
        const raw = await getJson(`${API_BASE}/subtitles/upasirasi/${epPath}?url=${enc}&api_key=${API_KEY}`)
        const d = raw?.data || {}
        const title = String(d.title || 'movie')
        const downloads: UnifiedLink[] = []

        if (Array.isArray(d.downloads)) {
          for (const dl of d.downloads) {
            const rawUrl = String(dl.link || dl.url || '')
            if (!rawUrl) continue
            downloads.push({
              label: `${dl.quality || 'HD'} ${dl.size ? `(${dl.size})` : ''}`.trim(),
              quality: String(dl.quality || 'HD'),
              size: String(dl.size || ''),
              url: rawUrl,
              directUrl: toDirectDownloadUrl(rawUrl, `${title}-${dl.quality || 'HD'}.mp4`),
              server: String(dl.server || 'Upasirasi'),
              isStream: isDirectVideoUrl(rawUrl),
            })
          }
        }
        if (Array.isArray(d.subtitles)) {
          for (const sub of d.subtitles) {
            const subUrl = sub.download_url || sub.direct_url
            if (!subUrl) continue
            downloads.push({
              label: sub.label || `${sub.language || 'Subtitle'} (.${sub.format || 'srt'})`,
              quality: String(sub.language || 'SUB'),
              size: String(sub.format || 'SRT').toUpperCase(),
              url: String(subUrl),
              directUrl: toDirectDownloadUrl(String(subUrl), `${title}-${sub.language || 'sub'}.${sub.format || 'srt'}`),
              server: 'Subtitle',
              isSub: true,
            })
          }
        }

        const seasons = Array.isArray(d.seasons)
          ? d.seasons.map((s: any) => ({
              season: String(s.season || 1),
              name: String(s.name || `Season ${s.season || 1}`),
              episodes: Array.isArray(s.episodes)
                ? s.episodes.map((ep: any) => ({
                    season: String(ep.season || s.season || 1),
                    episode: String(ep.episode || 1),
                    title: String(ep.title || `Episode ${ep.episode || 1}`),
                    url: q,
                  }))
                : [],
            }))
          : []

        return NextResponse.json({
          ok: true,
          data: {
            source: 'upasirasi',
            title,
            image: String(d.image || ''),
            story: String(d.story || ''),
            year: String(d.year || ''),
            rating: String(d.rating || d.imdb || ''),
            quality: String(d.quality_badge || d.quality || ''),
            duration: String(d.duration || ''),
            language: String(d.language || 'Sinhala Sub'),
            genres: Array.isArray(d.genres) ? d.genres : [],
            trailer: String(d.trailer || ''),
            downloads,
            seasons,
          },
        })
      }

      if (src === 'cinesubz') {
        const raw = await getJson(`${API_BASE}/movies/cinesubz/infodl?q=${enc}&api_key=${API_KEY}`)
        const d = raw?.data || {}
        const title = String(d.title || 'movie')
        const downloads: UnifiedLink[] = Array.isArray(d.downloads)
          ? d.downloads
              .filter((dl: any) => dl?.pay_link || dl?.link)
              .map((dl: any) => {
                const rawUrl = String(dl.pay_link || dl.link)
                return {
                  label: `${dl.quality || 'HD'} ${dl.size ? `(${dl.size})` : ''}`.trim(),
                  quality: String(dl.quality || 'HD'),
                  size: String(dl.size || ''),
                  url: rawUrl,
                  directUrl: rawUrl,
                  server: 'CineSubz',
                  isStream: isDirectVideoUrl(rawUrl),
                }
              })
          : []

        const episodes = Array.isArray(d.episodes)
          ? d.episodes
              .map((ep: any, idx: number) => ({
                season: '1',
                episode: String(ep.episode || idx + 1),
                title: String(ep.title || `Episode ${idx + 1}`),
                url: String(ep.link || ep.url || ''),
              }))
              .filter((e: any) => e.url)
          : []

        return NextResponse.json({
          ok: true,
          data: {
            source: 'cinesubz',
            title,
            image: String(d.image || ''),
            story: String(d.story || ''),
            year: String(d.year || ''),
            rating: String(d.rating || d.imdb || ''),
            quality: String(d.quality || ''),
            duration: String(d.duration || ''),
            language: String(d.language || d.tag || ''),
            genres: Array.isArray(d.genres) ? d.genres : [],
            trailer: String(d.trailer || ''),
            downloads,
            seasons: episodes.length ? [{ season: '1', name: 'Episodes', episodes }] : [],
          },
        })
      }

      if (src === 'sinhalasub') {
        const raw = await getJson(`${API_BASE}/movies/sinhalasub/infodl?q=${enc}&api_key=${API_KEY}`)
        const d = raw?.data || {}
        const title = String(d.title || 'movie')
        const downloads: UnifiedLink[] = Array.isArray(d.downloads)
          ? d.downloads
              .filter((dl: any) => dl?.link)
              .map((dl: any) => {
                const rawUrl = String(dl.link)
                return {
                  label: String(dl.name || `${dl.quality || 'HD'} (${dl.size || ''})`),
                  quality: String(dl.quality || 'HD'),
                  size: String(dl.size || ''),
                  url: rawUrl,
                  directUrl: toDirectDownloadUrl(rawUrl, `${title}-${dl.quality || 'HD'}.mp4`),
                  server: 'SinhalaSub',
                  isStream: isDirectVideoUrl(rawUrl),
                }
              })
          : []

        return NextResponse.json({
          ok: true,
          data: {
            source: 'sinhalasub',
            title,
            image: String(d.image || ''),
            story: String(d.story || ''),
            year: String(d.year || ''),
            rating: String(d.imdb && d.imdb !== 'N/A' ? d.imdb : ''),
            quality: 'HD',
            duration: '',
            language: String(d.language || ''),
            genres: Array.isArray(d.genres) ? d.genres : [],
            trailer: String(d.trailer || ''),
            downloads,
            seasons: [],
          },
        })
      }

      if (src === 'kmmovies') {
        const raw = await getJson(`${API_BASE}/movie/kmmovies/details?url=${enc}&api_key=${API_KEY}`)
        const title = String(raw?.title || 'movie')
        const downloads: UnifiedLink[] = []
        if (Array.isArray(raw?.downloads)) {
          for (const dl of raw.downloads) {
            if (dl.watch_online) {
              downloads.push({
                label: `Watch ${dl.quality_title || 'HD'}`,
                quality: 'STREAM',
                size: '',
                url: String(dl.watch_online),
                server: 'Stream',
                isStream: true,
              })
            }
            const m = dl.mirrors || {}
            const link = dl.direct_download_url || m.gofile || m.skydrop || m.transfer_it || m.vikingfile || dl.protect_url
            if (link) {
              downloads.push({
                label: String(dl.quality_title || 'HD Download'),
                quality: 'HD',
                size: '',
                url: String(link),
                directUrl: toDirectDownloadUrl(String(link), `${title}.mkv`),
                server: 'Mirror',
              })
            }
          }
        }
        return NextResponse.json({
          ok: true,
          data: {
            source: 'kmmovies',
            title,
            image: String(raw?.poster || ''),
            story: '',
            year: String(raw?.year || ''),
            rating: String(raw?.imdb_rating || ''),
            quality: 'WEB-DL',
            duration: '',
            language: Array.isArray(raw?.audio_languages) ? raw.audio_languages.join(', ') : '',
            genres: [],
            trailer: '',
            downloads,
            seasons: [],
          },
        })
      }
    }

    /* ---------------- TV EPISODE DOWNLOADS ---------------- */
    if (action === 'tv-dl') {
      if (!q) return NextResponse.json({ error: 'URL required' }, { status: 400 })
      const src = sourceParam || detectSource(q)
      const enc = encodeURIComponent(q)
      const links: UnifiedLink[] = []

      if (src === 'upasirasi') {
        const raw = await getJson(
          `${API_BASE}/subtitles/upasirasi/tv/dl?url=${enc}&season=${encodeURIComponent(season)}&episode=${encodeURIComponent(episode)}&api_key=${API_KEY}`
        )
        const d = raw?.data || {}
        if (Array.isArray(d.downloads)) {
          for (const dl of d.downloads) {
            if (!dl?.link) continue
            links.push({
              label: `${dl.quality || 'HD'} ${dl.size ? `(${dl.size})` : ''}`.trim(),
              quality: String(dl.quality || 'HD'),
              size: String(dl.size || ''),
              url: String(dl.link),
              directUrl: toDirectDownloadUrl(String(dl.link), `S${season}E${episode}-${dl.quality || 'HD'}.mp4`),
              server: String(dl.server || 'LM'),
              isStream: isDirectVideoUrl(String(dl.link)),
            })
          }
        }
        if (Array.isArray(d.subtitles)) {
          for (const sub of d.subtitles) {
            const subUrl = sub.download_url || sub.direct_url
            if (!subUrl) continue
            links.push({
              label: sub.label || 'Sinhala Subtitle (.ZIP)',
              quality: 'SUB',
              size: String(sub.format || 'ZIP').toUpperCase(),
              url: String(subUrl),
              directUrl: toDirectDownloadUrl(String(subUrl), `S${season}E${episode}-sub.${sub.format || 'zip'}`),
              server: 'Subtitle',
              isSub: true,
            })
          }
        }
      } else if (src === 'cinesubz') {
        const raw = await getJson(`${API_BASE}/movies/cinesubz/tv/dl?q=${enc}&api_key=${API_KEY}`)
        if (Array.isArray(raw?.data)) {
          for (const dl of raw.data) {
            const u = dl.pay_link || dl.link
            if (!u) continue
            links.push({
              label: `${dl.quality || 'HD'} ${dl.size ? `(${dl.size})` : ''}`.trim(),
              quality: String(dl.quality || 'HD'),
              size: String(dl.size || ''),
              url: String(u),
              directUrl: String(u),
              server: 'CineSubz',
            })
          }
        }
      } else if (src === 'sinhalasub') {
        const raw = await getJson(`${API_BASE}/movies/sinhalasub/tv/dl?q=${enc}&api_key=${API_KEY}`)
        if (Array.isArray(raw?.data)) {
          for (const dl of raw.data) {
            if (!dl?.link) continue
            links.push({
              label: String(dl.name || dl.quality || 'HD'),
              quality: String(dl.quality || 'HD'),
              size: String(dl.size || ''),
              url: String(dl.link),
              directUrl: toDirectDownloadUrl(String(dl.link), `S${season}E${episode}.mp4`),
              server: 'SinhalaSub',
              isStream: isDirectVideoUrl(String(dl.link)),
            })
          }
        }
      }

      return NextResponse.json({ ok: true, links })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load movies data.' },
      { status: 500 }
    )
  }
}
