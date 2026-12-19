import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const API_BASE = 'https://api.chaminduransika.com/api/v1'
const API_KEY =
  process.env.CHAMA_API_KEY || 'chama_api_9c55e3c6d014abbdf65054f9046a920b'

type SourceName =
  | 'cinesubz'
  | 'sinhalasub'
  | 'upasirasi'
  | 'awafim'
  | 'films365'
  | '1shows'
  | 'hdhub4u'
  | 'cartoonslk'
  | 'sinhalatop'
  | 'imdb'

type UnifiedItem = {
  title: string
  link: string
  image: string
  year?: string
  rating?: string
  quality?: string
  type: 'movie' | 'tv' | 'cartoon'
  source: SourceName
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
  isEmbed?: boolean
}

type EpisodeItem = {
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
      type:
        String(x?.type || '').toLowerCase().includes('tv') ||
        String(x?.link || '').includes('/tvshows/')
          ? ('tv' as const)
          : ('movie' as const),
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
      type:
        String(x?.type || '').toLowerCase().includes('tv') ||
        String(x?.link || '').includes('/tvshows/')
          ? ('tv' as const)
          : ('movie' as const),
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
      type:
        String(x?.type || '').toLowerCase().includes('tv') ||
        String(x?.link || '').includes('/tv/')
          ? ('tv' as const)
          : ('movie' as const),
      source: 'upasirasi' as const,
    }))
    .filter((x: UnifiedItem) => x.link)
}

function normAwafim(raw: any): UnifiedItem[] {
  const list = Array.isArray(raw?.data) ? raw.data : []
  return list
    .map((x: any) => ({
      title: String(x?.title || 'Untitled'),
      link: String(x?.link || x?.url || ''),
      image: String(x?.poster || x?.image || ''),
      year: x?.year ? String(x.year) : '',
      rating: '',
      quality: x?.type === 'tv' ? 'TV' : 'HD',
      type: x?.type === 'tv' ? ('tv' as const) : ('movie' as const),
      source: 'awafim' as const,
    }))
    .filter((x: UnifiedItem) => x.link)
}

function normCartoonsLk(raw: any): UnifiedItem[] {
  const list = Array.isArray(raw?.data) ? raw.data : []
  return list
    .map((x: any) => ({
      title: String(x?.title || 'Untitled')
        .replace(/Sinhala Dubbed/gi, ' • Sinhala Dub')
        .trim(),
      link: String(x?.url || x?.link || ''),
      image: String(x?.poster || x?.image || ''),
      year: '',
      rating: '',
      quality: String(x?.badge || 'DUB'),
      type: 'cartoon' as const,
      source: 'cartoonslk' as const,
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

function detectSource(url: string): SourceName {
  const u = url.toLowerCase()
  if (u.includes('cartoons.lk')) return 'cartoonslk'
  if (u.includes('sinhala.top')) return 'sinhalatop'
  if (u.includes('theawafim.net') || u.includes('awafim')) return 'awafim'
  if (u.includes('films365')) return 'films365'
  if (u.includes('1shows')) return '1shows'
  if (u.includes('hdhub4u')) return 'hdhub4u'
  if (u.includes('sinhalasub')) return 'sinhalasub'
  if (u.includes('upasirasi')) return 'upasirasi'
  return 'cinesubz'
}

function isDirectVideoUrl(url: string) {
  const u = url.toLowerCase()
  return (
    /\.(mp4|mkv|webm|m3u8)(\?|$)/i.test(u) ||
    u.includes('pixeldrain.com/api/file/') ||
    u.includes('workers.dev/s/') ||
    u.includes('wildshare.net/') ||
    u.includes('xstreamx.films365.org') ||
    u.includes('xdownloaderx.films365.org')
  )
}

function isEmbedUrl(url: string) {
  const u = url.toLowerCase()
  return (
    u.includes('vidsrc.') ||
    u.includes('embed.su') ||
    u.includes('autoembed.') ||
    u.includes('smashy.stream')
  )
}

function toProxyDownload(url: string, filename: string) {
  const clean = filename.replace(/[^\w\s.-]/g, '').trim() || 'heshan-video.mp4'
  return `/api/movies?action=download&url=${encodeURIComponent(url)}&name=${encodeURIComponent(clean)}`
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const action = searchParams.get('action') || 'home'
    const q = (searchParams.get('q') || '').trim()
    const sourceParam = (searchParams.get('source') || '') as SourceName | ''
    const season = searchParams.get('season') || '1'
    const episode = searchParams.get('episode') || '1'
    const episodeIndex = searchParams.get('episode_index') || '0'

    /* ---------------- VIDEO STREAM PROXY (With Referer & Range Support) ---------------- */
    if (action === 'stream') {
      const target = searchParams.get('url') || ''
      if (!target || !/^https?:\/\//i.test(target)) {
        return NextResponse.json({ error: 'Invalid stream URL' }, { status: 400 })
      }
      const range = req.headers.get('range')
      const reqHeaders: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      }
      if (target.includes('workers.dev') || target.includes('cartoons')) {
        reqHeaders['Referer'] = 'https://cartoons.lk/'
        reqHeaders['Origin'] = 'https://cartoons.lk'
      }
      if (range) reqHeaders['Range'] = range

      const upstream = await fetch(target, { headers: reqHeaders })
      if (!upstream.ok && upstream.status !== 206) {
        return NextResponse.json({ error: `Stream HTTP ${upstream.status}` }, { status: upstream.status })
      }

      const headers = new Headers()
      headers.set('Content-Type', upstream.headers.get('content-type') || 'video/mp4')
      headers.set('Accept-Ranges', 'bytes')
      const contentRange = upstream.headers.get('content-range')
      const contentLength = upstream.headers.get('content-length')
      if (contentRange) headers.set('Content-Range', contentRange)
      if (contentLength) headers.set('Content-Length', contentLength)

      return new NextResponse(upstream.body, {
        status: upstream.status === 206 ? 206 : 200,
        headers,
      })
    }

    /* ---------------- DIRECT FILE DOWNLOAD PROXY ---------------- */
    if (action === 'download') {
      const target = searchParams.get('url') || ''
      const name = (searchParams.get('name') || 'heshan-video.mp4').replace(/[^\w\s.-]/g, '')
      if (!target || !/^https?:\/\//i.test(target)) {
        return NextResponse.json({ error: 'Invalid download URL' }, { status: 400 })
      }
      if (!isDirectVideoUrl(target) && !target.includes('download/proxy') && !target.includes('subtitles')) {
        return NextResponse.redirect(target)
      }
      const reqHeaders: Record<string, string> = {
        'User-Agent': 'Mozilla/5.0',
      }
      if (target.includes('workers.dev') || target.includes('cartoons')) {
        reqHeaders['Referer'] = 'https://cartoons.lk/'
        reqHeaders['Origin'] = 'https://cartoons.lk'
      }
      const upstream = await fetch(target, { headers: reqHeaders })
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

    /* ---------------- HOME SHELVES ---------------- */
    if (action === 'home') {
      const [latestR, cartoonsR, siR, taR, enR, trendR] = await Promise.allSettled([
        getJson(`${API_BASE}/subtitles/upasirasi/latest?page=1&api_key=${API_KEY}`),
        getJson(`${API_BASE}/cartoonslk/latest?page=1&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/cinesubz/search?q=${encodeURIComponent('Sinhala')}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/cinesubz/search?q=${encodeURIComponent('Tamil')}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/cinesubz/search?q=${encodeURIComponent('Avatar')}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/sinhalasub/search?q=${encodeURIComponent('2025')}&api_key=${API_KEY}`),
      ])

      return NextResponse.json({
        ok: true,
        shelves: {
          latest: latestR.status === 'fulfilled' ? normUpasirasi(latestR.value).slice(0, 16) : [],
          cartoons: cartoonsR.status === 'fulfilled' ? normCartoonsLk(cartoonsR.value).slice(0, 16) : [],
          sinhala: siR.status === 'fulfilled' ? normCinesubz(siR.value).slice(0, 16) : [],
          tamil: taR.status === 'fulfilled' ? normCinesubz(taR.value).slice(0, 16) : [],
          english: enR.status === 'fulfilled' ? normCinesubz(enR.value).slice(0, 16) : [],
          trending: trendR.status === 'fulfilled' ? normSinhalasub(trendR.value).slice(0, 16) : [],
        },
      })
    }

    /* ---------------- CARTOONS TAB LATEST ---------------- */
    if (action === 'cartoons') {
      const page = searchParams.get('page') || '1'
      const raw = await getJson(`${API_BASE}/cartoonslk/latest?page=${encodeURIComponent(page)}&api_key=${API_KEY}`)
      return NextResponse.json({ ok: true, results: normCartoonsLk(raw) })
    }

    /* ---------------- UNIFIED SMART SEARCH ---------------- */
    if (action === 'search' || action === 'tv-search' || action === 'cartoon-search') {
      if (!q) return NextResponse.json({ ok: true, results: [] })
      const enc = encodeURIComponent(q)

      if (action === 'cartoon-search') {
        const [clR, csR] = await Promise.allSettled([
          getJson(`${API_BASE}/cartoonslk/search?q=${enc}&api_key=${API_KEY}`),
          getJson(`${API_BASE}/movies/cinesubz/search?q=${enc}&api_key=${API_KEY}`),
        ])
        const all: UnifiedItem[] = []
        if (clR.status === 'fulfilled') all.push(...normCartoonsLk(clR.value))
        if (csR.status === 'fulfilled') all.push(...normCinesubz(csR.value))
        return NextResponse.json({ ok: true, results: dedupeAndSort(all, q) })
      }

      if (action === 'tv-search') {
        const [awR, csR, ssR, upR] = await Promise.allSettled([
          getJson(`${API_BASE}/movies/awafim/tv/search?q=${enc}&api_key=${API_KEY}`),
          getJson(`${API_BASE}/movies/cinesubz/search?q=${enc}&api_key=${API_KEY}`),
          getJson(`${API_BASE}/movies/sinhalasub/tv/search?q=${enc}&api_key=${API_KEY}`),
          getJson(`${API_BASE}/subtitles/upasirasi/search?q=${enc}&api_key=${API_KEY}`),
        ])
        const all: UnifiedItem[] = []
        if (awR.status === 'fulfilled') all.push(...normAwafim(awR.value))
        if (csR.status === 'fulfilled') all.push(...normCinesubz(csR.value).filter((x) => x.type === 'tv'))
        if (ssR.status === 'fulfilled') all.push(...normSinhalasub(ssR.value))
        if (upR.status === 'fulfilled') all.push(...normUpasirasi(upR.value).filter((x) => x.type === 'tv'))
        return NextResponse.json({ ok: true, results: dedupeAndSort(all, q) })
      }

      const [csR, ssR, upR, awR, clR] = await Promise.allSettled([
        getJson(`${API_BASE}/movies/cinesubz/search?q=${enc}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/sinhalasub/search?q=${enc}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/subtitles/upasirasi/search?q=${enc}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/movies/awafim/search?q=${enc}&api_key=${API_KEY}`),
        getJson(`${API_BASE}/cartoonslk/search?q=${enc}&api_key=${API_KEY}`),
      ])
      const all: UnifiedItem[] = []
      if (csR.status === 'fulfilled') all.push(...normCinesubz(csR.value))
      if (ssR.status === 'fulfilled') all.push(...normSinhalasub(ssR.value))
      if (upR.status === 'fulfilled') all.push(...normUpasirasi(upR.value))
      if (awR.status === 'fulfilled') all.push(...normAwafim(awR.value))
      if (clR.status === 'fulfilled') all.push(...normCartoonsLk(clR.value))
      return NextResponse.json({ ok: true, results: dedupeAndSort(all, q) })
    }

    /* ---------------- DETAILS (ALL SOURCES) ---------------- */
    if (action === 'details') {
      if (!q) return NextResponse.json({ error: 'URL required' }, { status: 400 })
      const src = sourceParam || detectSource(q)
      const enc = encodeURIComponent(q)

      /* ---- CARTOONS.LK ---- */
      if (src === 'cartoonslk') {
        const raw = await getJson(`${API_BASE}/cartoonslk/info?url=${enc}&api_key=${API_KEY}`)
        const episodes: EpisodeItem[] = Array.isArray(raw?.episodes)
          ? raw.episodes.map((ep: any, idx: number) => ({
              season: '1',
              episode: String(ep.number || idx + 1),
              episodeIndex: typeof ep.episode_index === 'number' ? ep.episode_index : idx,
              title: ep.title ? String(ep.title) : `Episode ${ep.number || idx + 1}`,
              url: q,
              quality: String(ep.resolution || '720p'),
              size: String(ep.size || ''),
            }))
          : []

        return NextResponse.json({
          ok: true,
          data: {
            source: 'cartoonslk',
            title: String(raw?.title || 'Untitled'),
            image: String(raw?.poster || raw?.image || ''),
            story: String(raw?.description || ''),
            year: '',
            rating: '',
            quality: episodes[0]?.quality || '720p',
            duration: '',
            language: 'Sinhala Dubbed',
            genres: ['Cartoon', 'Sinhala Dubbed'],
            trailer: '',
            downloads: [],
            seasons: episodes.length
              ? [{ season: '1', name: `Episodes (${episodes.length})`, episodes }]
              : [],
          },
        })
      }

      /* ---- AWAFIM (MOVIE & TV) ---- */
      if (src === 'awafim') {
        const isTv = q.toLowerCase().includes('season-')
        const raw = await getJson(
          `${API_BASE}/movies/awafim/${isTv ? 'tv/info' : 'infodl'}?q=${enc}&api_key=${API_KEY}`
        )
        const d = raw?.data || {}
        const downloads: UnifiedLink[] = []
        const dlUrl = d.direct_download || d.download?.download_url || d.download?.wildshare_url
        if (dlUrl) {
          downloads.push({
            label: d.download?.file_name || `${d.title || 'Movie'} (.mkv)`,
            quality: 'HD MKV',
            size: String(d.download?.file_size || 'Direct File'),
            url: `/api/movies?action=stream&url=${encodeURIComponent(String(dlUrl))}`,
            directUrl: toProxyDownload(String(dlUrl), d.download?.file_name || `${d.title || 'movie'}.mkv`),
            server: 'WildShare Direct',
            isStream: true,
          })
        }
        const episodes: EpisodeItem[] = Array.isArray(d.episodes)
          ? d.episodes.map((ep: any, idx: number) => ({
              season: '1',
              episode: String(ep.episode_number || idx + 1),
              title: String(ep.title || `Episode ${idx + 1}`),
              url: String(ep.wildshare_url || ep.url || ''),
              streamUrl: `/api/movies?action=stream&url=${encodeURIComponent(String(ep.wildshare_url || ep.url || ''))}`,
              directUrl: toProxyDownload(String(ep.wildshare_url || ep.url || ''), `Ep${ep.episode_number || idx + 1}.mkv`),
              quality: 'MKV',
              size: String(ep.file_size || ''),
            }))
          : []

        return NextResponse.json({
          ok: true,
          data: {
            source: 'awafim',
            title: String(d.title || 'Untitled'),
            image: String(d.poster || ''),
            story: String(d.description || ''),
            year: String(d.year || ''),
            rating: '',
            quality: isTv ? 'TV Series' : 'MKV HD',
            duration: '',
            language: 'English',
            genres: Array.isArray(d.genres) ? d.genres : [],
            trailer: '',
            downloads,
            seasons: episodes.length
              ? [{ season: '1', name: `Episodes (${episodes.length})`, episodes }]
              : [],
          },
        })
      }

      /* ---- FILMS365 ---- */
      if (src === 'films365') {
        const raw = await getJson(`${API_BASE}/movies/films365/infodl?q=${enc}&api_key=${API_KEY}`)
        const d = raw?.data || {}
        const downloads: UnifiedLink[] = []
        if (Array.isArray(d.stream_players)) {
          for (const sp of d.stream_players) {
            if (!sp?.embed_url) continue
            downloads.push({
              label: String(sp.name || 'Stream Player'),
              quality: 'STREAM',
              size: 'Watch Online',
              url: String(sp.embed_url),
              server: 'Embed Player',
              isStream: true,
              isEmbed: true,
            })
          }
        }
        if (d.direct_stream) {
          downloads.push({
            label: 'Direct MP4 Stream',
            quality: 'HD',
            size: 'Fast Stream',
            url: String(d.direct_stream),
            directUrl: String(d.direct_download || d.direct_stream),
            server: 'Films365',
            isStream: true,
          })
        }
        if (d.direct_download) {
          downloads.push({
            label: '1080p MP4 Download',
            quality: '1080p',
            size: 'Direct MP4',
            url: String(d.direct_download),
            directUrl: toProxyDownload(String(d.direct_download), `${d.title || 'movie'}.mp4`),
            server: 'Films365 DL',
          })
        }
        return NextResponse.json({
          ok: true,
          data: {
            source: 'films365',
            title: String(d.title || 'Untitled'),
            image: String(d.image || d.backdrop || ''),
            story: String(d.story || ''),
            year: String(d.year || ''),
            rating: String(d.rating || ''),
            quality: '1080p',
            duration: String(d.duration || ''),
            language: 'English',
            genres: Array.isArray(d.genres) ? d.genres : [],
            trailer: '',
            downloads,
            seasons: [],
          },
        })
      }

      /* ---- 1SHOWS ---- */
      if (src === '1shows') {
        const raw = await getJson(`${API_BASE}/movies/1shows/infodl?q=${enc}&api_key=${API_KEY}`)
        const d = raw?.data || {}
        const downloads: UnifiedLink[] = Array.isArray(d.downloads)
          ? d.downloads
              .filter((dl: any) => dl?.link)
              .map((dl: any) => ({
                label: String(dl.title || dl.quality || 'Stream Server'),
                quality: String(dl.quality || 'HD'),
                size: String(dl.size || 'Cloud Stream'),
                url: String(dl.link),
                server: '1Shows',
                isStream: true,
                isEmbed: isEmbedUrl(String(dl.link)),
              }))
          : []
        return NextResponse.json({
          ok: true,
          data: {
            source: '1shows',
            title: String(d.title || 'Untitled'),
            image: String(d.image || ''),
            story: String(d.story || ''),
            year: String(d.year || ''),
            rating: String(d.imdb || ''),
            quality: 'HD 1080p',
            duration: '',
            language: 'Multi Audio',
            genres: [],
            trailer: '',
            downloads,
            seasons: [],
          },
        })
      }

      /* ---- HDHUB4U (filters out relative related-movie links) ---- */
      if (src === 'hdhub4u') {
        const raw = await getJson(`${API_BASE}/movies/hdhub4u/infodl?q=${enc}&api_key=${API_KEY}`)
        const d = raw?.data || {}
        const downloads: UnifiedLink[] = Array.isArray(d.downloads)
          ? d.downloads
              .filter((dl: any) => typeof dl?.link === 'string' && /^https?:\/\//i.test(dl.link))
              .slice(0, 12)
              .map((dl: any) => ({
                label: String(dl.name || `${dl.quality || 'HD'} (${dl.size || ''})`),
                quality: String(dl.quality || 'HD'),
                size: String(dl.size || ''),
                url: String(dl.link),
                directUrl: String(dl.link),
                server: 'HDHub4u',
              }))
          : []
        return NextResponse.json({
          ok: true,
          data: {
            source: 'hdhub4u',
            title: String(d.title || 'Untitled'),
            image: String(d.image && d.image.startsWith('http') ? d.image : ''),
            story: String(d.story || '').slice(0, 400),
            year: String(d.year || ''),
            rating: String(d.imdb || ''),
            quality: 'WEB-DL',
            duration: '',
            language: 'English / Dual',
            genres: [],
            trailer: '',
            downloads,
            seasons: [],
          },
        })
      }

      /* ---- SINHALATOP ---- */
      if (src === 'sinhalatop') {
        const raw = await getJson(`${API_BASE}/cartoons/sinhalatop/infodl?q=${enc}&api_key=${API_KEY}`)
        const d = raw?.data || {}
        const downloads: UnifiedLink[] = Array.isArray(d.downloads)
          ? d.downloads
              .filter((dl: any) => dl?.link)
              .map((dl: any) => ({
                label: String(dl.name || 'Subtitle ZIP'),
                quality: 'SUB',
                size: 'ZIP',
                url: String(dl.link),
                directUrl: String(dl.link),
                server: 'SinhalaTop',
                isSub: true,
              }))
          : []
        return NextResponse.json({
          ok: true,
          data: {
            source: 'sinhalatop',
            title: String(d.title || 'Untitled'),
            image: String(d.image || ''),
            story: String(d.story || ''),
            year: '',
            rating: String(d.imdb || ''),
            quality: 'SUB',
            duration: '',
            language: String(d.language || 'Sinhala Sub'),
            genres: Array.isArray(d.genres) ? d.genres : [],
            trailer: String(d.trailer || ''),
            downloads,
            seasons: [],
          },
        })
      }

      /* ---- UPASIRASI ---- */
      if (src === 'upasirasi') {
        const isTvUrl = /\/(tv|tvshows)\//i.test(q)
        const raw = await getJson(
          `${API_BASE}/subtitles/upasirasi/${isTvUrl ? 'tv/info' : 'infodl'}?url=${enc}&api_key=${API_KEY}`
        )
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
              directUrl: toProxyDownload(rawUrl, `${title}-${dl.quality || 'HD'}.mp4`),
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
              quality: 'SUB',
              size: String(sub.format || 'SRT').toUpperCase(),
              url: String(subUrl),
              directUrl: toProxyDownload(String(subUrl), `${title}-sub.${sub.format || 'srt'}`),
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

      /* ---- SINHALASUB ---- */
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
                  directUrl: toProxyDownload(rawUrl, `${title}-${dl.quality || 'HD'}.mp4`),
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

      /* ---- CINESUBZ ---- */
      const raw = await getJson(`${API_BASE}/movies/cinesubz/infodl?q=${enc}&api_key=${API_KEY}`)
      const d = raw?.data || {}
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
      const episodes: EpisodeItem[] = Array.isArray(d.episodes)
        ? d.episodes
            .map((ep: any, idx: number) => ({
              season: '1',
              episode: String(ep.episode || idx + 1),
              title: String(ep.title || `Episode ${idx + 1}`),
              url: String(ep.link || ep.url || ''),
            }))
            .filter((e: EpisodeItem) => e.url)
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
          downloads,
          seasons: episodes.length ? [{ season: '1', name: 'Episodes', episodes }] : [],
        },
      })
    }

    /* ---------------- TV / CARTOON EPISODE DOWNLOAD & STREAM ---------------- */
    if (action === 'tv-dl') {
      if (!q) return NextResponse.json({ error: 'URL required' }, { status: 400 })
      const src = sourceParam || detectSource(q)
      const enc = encodeURIComponent(q)
      const links: UnifiedLink[] = []

      if (src === 'cartoonslk') {
        const raw = await getJson(
          `${API_BASE}/cartoonslk/download?url=${enc}&episode_index=${encodeURIComponent(episodeIndex)}&api_key=${API_KEY}`
        )
        const stream = raw?.stream_url || raw?.direct_download || raw?.download_url
        const fast = raw?.fast_download || raw?.direct_download || raw?.download_url
        if (stream) {
          links.push({
            label: `Episode ${Number(episodeIndex) + 1} (Direct R2 Stream & DL)`,
            quality: 'HD MP4',
            size: 'Fast Server',
            url: `/api/movies?action=stream&url=${encodeURIComponent(String(stream))}`,
            directUrl: String(fast || stream),
            server: 'CartoonsLK R2',
            isStream: true,
          })
        }
      } else if (src === 'films365') {
        const raw = await getJson(`${API_BASE}/movies/films365/tv/dl?q=${enc}&api_key=${API_KEY}`)
        const d = raw?.data || {}
        if (d.stream_url) {
          links.push({
            label: `${d.title || 'Episode'} Stream`,
            quality: 'HD',
            size: 'Stream',
            url: String(d.stream_url),
            directUrl: String(d.download_url || d.stream_url),
            server: 'Films365',
            isStream: true,
          })
        }
      } else if (src === 'upasirasi') {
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
              directUrl: toProxyDownload(String(dl.link), `S${season}E${episode}.mp4`),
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
              directUrl: toProxyDownload(String(subUrl), `S${season}E${episode}-sub.zip`),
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
              directUrl: toProxyDownload(String(dl.link), `S${season}E${episode}.mp4`),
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
