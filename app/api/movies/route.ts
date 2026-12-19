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

function dedupe(items: UnifiedItem[]): UnifiedItem[] {
  const seen = new Set<string>()
  const out: UnifiedItem[] = []
  for (const it of items) {
    const k = it.link.replace(/\/$/, '').toLowerCase()
    if (seen.has(k)) continue
    seen.add(k)
    out.push(it)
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

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const action = searchParams.get('action') || 'home'
    const q = (searchParams.get('q') || '').trim()
    const sourceParam = searchParams.get('source') || ''
    const season = searchParams.get('season') || '1'
    const episode = searchParams.get('episode') || '1'

    /* ---------------- HOME SHELVES (parallel) ---------------- */
    if (action === 'home') {
      const [latestR, enR, taR, siR] = await Promise.allSettled([
        getJson(`${API_BASE}/subtitles/upasirasi/latest?page=1&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/cinesubz/search?q=${encodeURIComponent('Avengers')}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/cinesubz/search?q=${encodeURIComponent('Tamil')}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/cinesubz/search?q=${encodeURIComponent('Sinhala')}&api_key=${API_KEY}`),
      ])

      return NextResponse.json({
        ok: true,
        shelves: {
          latest: latestR.status === 'fulfilled' ? normUpasirasi(latestR.value).slice(0, 12) : [],
          english: enR.status === 'fulfilled' ? normCinesubz(enR.value).slice(0, 12) : [],
          tamil: taR.status === 'fulfilled' ? normCinesubz(taR.value).slice(0, 12) : [],
          sinhala: siR.status === 'fulfilled' ? normCinesubz(siR.value).slice(0, 12) : [],
        },
      })
    }

    /* ---------------- UNIFIED SEARCH ---------------- */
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
        return NextResponse.json({ ok: true, results: dedupe(all) })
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
      return NextResponse.json({ ok: true, results: dedupe(all) })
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
        const downloads: UnifiedLink[] = []

        if (Array.isArray(d.downloads)) {
          for (const dl of d.downloads) {
            if (!dl?.link && !dl?.url) continue
            downloads.push({
              label: `${dl.quality || 'HD'} ${dl.size ? `(${dl.size})` : ''}`.trim(),
              quality: String(dl.quality || 'HD'),
              size: String(dl.size || ''),
              url: String(dl.link || dl.url),
              server: String(dl.server || 'Upasirasi'),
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
            title: String(d.title || 'Untitled'),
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
        const downloads: UnifiedLink[] = Array.isArray(d.downloads)
          ? d.downloads
              .filter((dl: any) => dl?.pay_link || dl?.link)
              .map((dl: any) => ({
                label: `${dl.quality || 'HD'} ${dl.size ? `(${dl.size})` : ''}`.trim(),
                quality: String(dl.quality || 'HD'),
                size: String(dl.size || ''),
                url: String(dl.pay_link || dl.link),
                server: 'CineSubz',
              }))
          : []

        const episodes = Array.isArray(d.episodes)
          ? d.episodes.map((ep: any, idx: number) => ({
              season: '1',
              episode: String(ep.episode || idx + 1),
              title: String(ep.title || `Episode ${idx + 1}`),
              url: String(ep.link || ep.url || ''),
            })).filter((e: any) => e.url)
          : []

        return NextResponse.json({
          ok: true,
          data: {
            source: 'cinesubz',
            title: String(d.title || 'Untitled'),
            image: String(d.image || ''),
            story: String(d.story || ''),
            year: String(d.year || ''),
            rating: String(d.rating || d.imdb || ''),
            quality: String(d.quality || ''),
            duration: String(d.duration || ''),
            language: String(d.language || d.tag || ''),
            genres: Array.isArray(d.genres) ? d.genres : [],
            trailer: String(d.trailer || ''),
            cast: Array.isArray(d.cast) ? d.cast.slice(0, 8) : [],
            downloads,
            seasons: episodes.length ? [{ season: '1', name: 'Episodes', episodes }] : [],
          },
        })
      }

      if (src === 'sinhalasub') {
        const raw = await getJson(`${API_BASE}/movies/sinhalasub/infodl?q=${enc}&api_key=${API_KEY}`)
        const d = raw?.data || {}
        const downloads: UnifiedLink[] = Array.isArray(d.downloads)
          ? d.downloads
              .filter((dl: any) => dl?.link)
              .map((dl: any) => ({
                label: String(dl.name || `${dl.quality || 'HD'} (${dl.size || ''})`),
                quality: String(dl.quality || 'HD'),
                size: String(dl.size || ''),
                url: String(dl.link),
                server: 'SinhalaSub',
              }))
          : []

        return NextResponse.json({
          ok: true,
          data: {
            source: 'sinhalasub',
            title: String(d.title || 'Untitled'),
            image: String(d.image || ''),
            story: String(d.story || ''),
            year: String(d.year || ''),
            rating: String(d.imdb && d.imdb !== 'N/A' ? d.imdb : ''),
            quality: 'HD',
            duration: '',
            language: String(d.language || ''),
            genres: Array.isArray(d.genres) ? d.genres : [],
            trailer: String(d.trailer || ''),
            cast: Array.isArray(d.cast) ? d.cast.slice(0, 8) : [],
            downloads,
            seasons: [],
          },
        })
      }

      if (src === 'kmmovies') {
        const raw = await getJson(`${API_BASE}/movie/kmmovies/details?url=${enc}&api_key=${API_KEY}`)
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
                server: 'Mirror',
              })
            }
          }
        }
        return NextResponse.json({
          ok: true,
          data: {
            source: 'kmmovies',
            title: String(raw?.title || 'Untitled'),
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
              server: String(dl.server || 'LM'),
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
              server: 'SinhalaSub',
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
