import { NextResponse } from 'next/server'

const API_KEY = 'chama_api_9c55e3c6d014abbdf65054f9046a920b'
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function normalizeSpotifyUrl(input: string): string {
  const s = input.trim()
  if (s.startsWith('spotify:track:')) {
    const id = s.split(':')[2]
    return id ? `https://open.spotify.com/track/${id}` : s
  }
  if (/^[A-Za-z0-9]{22}$/.test(s)) {
    return `https://open.spotify.com/track/${s}`
  }
  return s
}

function isYoutubeUrl(url: string): boolean {
  return /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)/i.test(url)
}

function cleanArtistName(raw: string): string {
  return raw
    .replace(/^Spotify\s+and\s+/i, '')
    .replace(/HESHAN OFC Verified Audio/gi, '')
    .replace(/-\s*Topic/gi, '')
    .trim()
}

function extractAudioUrl(obj: any, depth = 0): string {
  if (!obj || depth > 6) return ''
  if (typeof obj === 'string') {
    const s = obj.trim()
    if (
      s.startsWith('http') &&
      !s.includes('open.spotify.com') &&
      !s.includes('i.scdn.co') &&
      !s.includes('youtube.com/watch') &&
      !s.includes('youtu.be/') &&
      !s.includes('ytimg.com') &&
      !s.match(/\.(jpg|jpeg|png|webp)(\?|$)/i)
    ) {
      return s
    }
    return ''
  }
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const found = extractAudioUrl(item, depth + 1)
      if (found) return found
    }
    return ''
  }
  if (typeof obj === 'object') {
    const priorityKeys = [
      'download_url',
      'downloadUrl',
      'audio_url',
      'audioUrl',
      'mp3_url',
      'mp3Url',
      'audio',
      'mp3',
      'download',
      'stream',
      'url',
      'link',
    ]
    for (const k of priorityKeys) {
      if (k in obj) {
        const found = extractAudioUrl(obj[k], depth + 1)
        if (found) return found
      }
    }
    for (const k of Object.keys(obj)) {
      if (!priorityKeys.includes(k)) {
        const found = extractAudioUrl(obj[k], depth + 1)
        if (found) return found
      }
    }
  }
  return ''
}

async function fetchJson(endpoint: string, timeoutMs = 15000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(endpoint, {
      cache: 'no-store',
      signal: controller.signal,
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    })
    const data = await res.json().catch(() => ({}))
    return { ok: res.ok, data }
  } catch {
    return { ok: false, data: {} }
  } finally {
    clearTimeout(timer)
  }
}

async function fetchYoutubeMp3(ytUrl: string, quality: string) {
  // 1. Try requested quality (e.g. 320kbps)
  const res = await fetchJson(
    `https://api.chamindu.site/api/v1/youtube/mp3?url=${encodeURIComponent(ytUrl)}&quality=${encodeURIComponent(quality)}&api_key=${API_KEY}`
  )
  const payload = res.data?.result || res.data?.data || res.data
  let downloadUrl = extractAudioUrl(payload)

  // 2. Auto-fallback to 128kbps if 320kbps fails on this specific track
  if (!downloadUrl && quality !== '128kbps') {
    const res128 = await fetchJson(
      `https://api.chamindu.site/api/v1/youtube/mp3?url=${encodeURIComponent(ytUrl)}&quality=128kbps&api_key=${API_KEY}`
    )
    const p128 = res128.data?.result || res128.data?.data || res128.data
    downloadUrl = extractAudioUrl(p128)
    if (downloadUrl) {
      return { ok: true, payload: p128, downloadUrl }
    }
  }

  return { ok: Boolean(downloadUrl), payload, downloadUrl }
}

async function searchYoutubeAndGetMp3(query: string, quality: string) {
  // 1. Try Chamindu YouTube search endpoints
  const searchEndpoints = [
    `https://api.chamindu.site/api/v1/youtube/search?q=${encodeURIComponent(query)}&api_key=${API_KEY}`,
    `https://api.chamindu.site/api/v1/search/youtube?q=${encodeURIComponent(query)}&api_key=${API_KEY}`,
  ]

  for (const ep of searchEndpoints) {
    const sRes = await fetchJson(ep, 10000)
    const list =
      (Array.isArray(sRes.data?.result) && sRes.data.result) ||
      (Array.isArray(sRes.data?.results) && sRes.data.results) ||
      (Array.isArray(sRes.data?.data) && sRes.data.data) ||
      (Array.isArray(sRes.data) && sRes.data) ||
      []

    for (const item of list.slice(0, 3)) {
      const u = String(item?.url || item?.link || (item?.videoId ? `https://www.youtube.com/watch?v=${item.videoId}` : ''))
      if (isYoutubeUrl(u)) {
        const mp3Res = await fetchYoutubeMp3(u, quality)
        if (mp3Res.ok && mp3Res.downloadUrl) {
          return {
            ok: true,
            downloadUrl: mp3Res.downloadUrl,
            title: String(mp3Res.payload?.title || item?.title || query),
            artist: String(mp3Res.payload?.artist || item?.author || ''),
            thumbnail: String(mp3Res.payload?.thumbnail || item?.thumbnail || ''),
          }
        }
      }
    }
  }

  // 2. YouTube HTML search fallback (Collect up to 3 unique videoIds and try each)
  try {
    const htmlRes = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, cache: 'no-store' }
    )
    const html = await htmlRes.text()
    const matches = [...html.matchAll(/"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})"/g)]
    const fallbackMatches = matches.length ? matches : [...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)]

    const uniqueIds: string[] = []
    for (const m of fallbackMatches) {
      if (m[1] && !uniqueIds.includes(m[1])) uniqueIds.push(m[1])
      if (uniqueIds.length >= 3) break
    }

    for (const vid of uniqueIds) {
      const ytUrl = `https://www.youtube.com/watch?v=${vid}`
      const mp3Res = await fetchYoutubeMp3(ytUrl, quality)
      if (mp3Res.ok && mp3Res.downloadUrl) {
        return {
          ok: true,
          downloadUrl: mp3Res.downloadUrl,
          title: String(mp3Res.payload?.title || query),
          artist: String(mp3Res.payload?.artist || ''),
          thumbnail: String(mp3Res.payload?.thumbnail || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`),
        }
      }
    }
  } catch {}

  return { ok: false, downloadUrl: '', title: '', artist: '', thumbnail: '' }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const rawUrl = String(searchParams.get('url') || '').trim()
  const titleHint = String(searchParams.get('title') || '').trim()
  const artistHint = cleanArtistName(String(searchParams.get('artist') || ''))
  const quality = String(searchParams.get('quality') || '320kbps').trim()

  if (!rawUrl) {
    return NextResponse.json({ error: 'Track or video URL is required.' }, { status: 400 })
  }

  // Case 1: Direct YouTube link
  if (isYoutubeUrl(rawUrl)) {
    const ytRes = await fetchYoutubeMp3(rawUrl, quality)
    if (!ytRes.ok) {
      return NextResponse.json({ error: 'Unable to fetch MP3 from this YouTube link.' }, { status: 404 })
    }
    const p = ytRes.payload || {}
    return NextResponse.json({
      title: String(p?.title || titleHint || 'YouTube Audio'),
      artist: cleanArtistName(String(p?.artist || p?.author || artistHint || '')),
      thumbnail: String(p?.thumbnail || p?.image || ''),
      downloadUrl: ytRes.downloadUrl,
    })
  }

  // Case 2: Spotify link -> try /spotify/track + /spotify/download
  const spotifyUrl = normalizeSpotifyUrl(rawUrl)

  const [trackMetaRes, dlRes] = await Promise.all([
    fetchJson(
      `https://api.chamindu.site/api/v1/spotify/track?url=${encodeURIComponent(spotifyUrl)}&api_key=${API_KEY}`,
      12000
    ),
    fetchJson(
      `https://api.chamindu.site/api/v1/spotify/download?q=${encodeURIComponent(spotifyUrl)}&quality=${encodeURIComponent(quality)}&api_key=${API_KEY}`,
      14000
    ),
  ])

  const meta = trackMetaRes.data?.result || trackMetaRes.data?.data || trackMetaRes.data || {}
  const dlPayload = dlRes.data?.result || dlRes.data?.data || dlRes.data || {}

  const resolvedTitle = String(meta?.title || meta?.name || dlPayload?.title || titleHint || 'Spotify Track')
  const resolvedArtist = cleanArtistName(String(meta?.artist || meta?.artists || dlPayload?.artist || artistHint || ''))
  const resolvedThumb = String(meta?.thumbnail || meta?.image || meta?.cover || dlPayload?.thumbnail || '')

  const directMp3 = extractAudioUrl(dlPayload) || extractAudioUrl(meta)
  if (directMp3) {
    return NextResponse.json({
      title: resolvedTitle,
      artist: resolvedArtist,
      thumbnail: resolvedThumb,
      downloadUrl: directMp3,
    })
  }

  // Case 3: Clean query fallback (Avoid duplicate artist if title already contains artist name)
  const baseTitle = resolvedTitle !== 'Spotify Track' ? resolvedTitle : titleHint
  const cleanQuery =
    resolvedArtist && !baseTitle.toLowerCase().includes(resolvedArtist.toLowerCase())
      ? `${baseTitle} ${resolvedArtist} audio`
      : `${baseTitle} audio`

  if (cleanQuery.trim()) {
    const ytFallback = await searchYoutubeAndGetMp3(cleanQuery.trim(), quality)
    if (ytFallback.ok && ytFallback.downloadUrl) {
      return NextResponse.json({
        title: baseTitle || ytFallback.title,
        artist: resolvedArtist || cleanArtistName(ytFallback.artist),
        thumbnail: resolvedThumb || ytFallback.thumbnail,
        downloadUrl: ytFallback.downloadUrl,
      })
    }
  }

  return NextResponse.json(
    { error: 'Unable to load audio stream for this track. Please try another version.' },
    { status: 404 }
  )
}
