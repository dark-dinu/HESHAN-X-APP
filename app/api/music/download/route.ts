import { NextResponse } from 'next/server'

const API_KEY = process.env.CHAMINDU_API_KEY || 'chama_api_9c55e3c6d014abbdf65054f9046a920b'
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/125.0.0.0 Mobile Safari/537.36'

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

async function fetchJson(endpoint: string, timeoutMs = 14000) {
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
  const res = await fetchJson(
    `https://api.chamindu.site/api/v1/youtube/mp3?url=${encodeURIComponent(ytUrl)}&quality=${encodeURIComponent(quality)}&api_key=${API_KEY}`
  )
  const payload = res.data?.result || res.data?.data || res.data
  const downloadUrl = extractAudioUrl(payload)
  return { ok: Boolean(downloadUrl), payload, downloadUrl }
}

// Cloud IP block වෙන්නේ නැති Public YouTube JSON APIs වලින් Video ID එක සොයාගැනීම
async function findYoutubeVideoIds(query: string): Promise<string[]> {
  const ids: string[] = []

  // 1. Piped API instances
  const pipedInstances = [
    'https://pipedapi.kavin.rocks',
    'https://pipedapi.tokhmi.xyz',
    'https://pipedapi.moomoo.me',
  ]

  for (const base of pipedInstances) {
    if (ids.length >= 3) break
    const res = await fetchJson(`${base}/search?q=${encodeURIComponent(query)}&filter=music_songs`, 6000)
    const items = Array.isArray(res.data?.items) ? res.data.items : []
    for (const it of items) {
      const m = String(it?.url || '').match(/v=([a-zA-Z0-9_-]{11})/)
      if (m?.[1] && !ids.includes(m[1])) ids.push(m[1])
      if (ids.length >= 3) break
    }
  }

  // 2. Invidious API fallback
  if (ids.length === 0) {
    const invInstances = [
      'https://inv.nadeko.net',
      'https://invidious.nerdvpn.de',
    ]
    for (const base of invInstances) {
      if (ids.length >= 3) break
      const res = await fetchJson(`${base}/api/v1/search?q=${encodeURIComponent(query)}&type=video`, 6000)
      const items = Array.isArray(res.data) ? res.data : []
      for (const it of items) {
        if (it?.videoId && !ids.includes(it.videoId)) ids.push(it.videoId)
        if (ids.length >= 3) break
      }
    }
  }

  return ids
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const rawUrl = String(searchParams.get('url') || '').trim()
  const titleHint = String(searchParams.get('title') || '').trim()
  const artistHint = String(searchParams.get('artist') || '').trim()
  const quality = String(searchParams.get('quality') || '320kbps').trim()

  if (!rawUrl) {
    return NextResponse.json({ error: 'Track or video URL is required.' }, { status: 400 })
  }

  // Case 1: Direct YouTube link -> use /api/v1/youtube/mp3
  if (isYoutubeUrl(rawUrl)) {
    let ytRes = await fetchYoutubeMp3(rawUrl, quality)
    if (!ytRes.ok && quality !== '128kbps') {
      ytRes = await fetchYoutubeMp3(rawUrl, '128kbps')
    }
    if (ytRes.ok && ytRes.downloadUrl) {
      const p = ytRes.payload || {}
      return NextResponse.json({
        title: String(p?.title || titleHint || 'YouTube Audio'),
        artist: String(p?.artist || p?.author || artistHint || ''),
        thumbnail: String(p?.thumbnail || p?.image || ''),
        downloadUrl: ytRes.downloadUrl,
      })
    }
  }

  // Case 2: Spotify link -> try /spotify/track + /spotify/download first
  const spotifyUrl = normalizeSpotifyUrl(rawUrl)
  const [trackMetaRes, dlRes] = await Promise.all([
    fetchJson(
      `https://api.chamindu.site/api/v1/spotify/track?url=${encodeURIComponent(spotifyUrl)}&api_key=${API_KEY}`,
      10000
    ),
    fetchJson(
      `https://api.chamindu.site/api/v1/spotify/download?q=${encodeURIComponent(spotifyUrl)}&quality=${encodeURIComponent(quality)}&api_key=${API_KEY}`,
      12000
    ),
  ])

  const meta = trackMetaRes.data?.result || trackMetaRes.data?.data || trackMetaRes.data || {}
  const dlPayload = dlRes.data?.result || dlRes.data?.data || dlRes.data || {}

  const resolvedTitle = String(meta?.title || meta?.name || dlPayload?.title || titleHint || 'Spotify Track')
  const resolvedArtist = String(meta?.artist || meta?.artists || dlPayload?.artist || artistHint || '')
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

  // Case 3: Fallback via Piped/Invidious Video ID + Chamindu /youtube/mp3
  const searchQuery = [
    resolvedTitle !== 'Spotify Track' ? resolvedTitle : titleHint,
    resolvedArtist.replace(/HESHAN OFC Verified Audio/gi, '').trim(),
    'audio',
  ]
    .filter(Boolean)
    .join(' ')
    .trim()

  if (searchQuery) {
    const videoIds = await findYoutubeVideoIds(searchQuery)
    for (const vid of videoIds) {
      const ytUrl = `https://www.youtube.com/watch?v=${vid}`
      const mp3Res = await fetchYoutubeMp3(ytUrl, quality)
      if (mp3Res.ok && mp3Res.downloadUrl) {
        return NextResponse.json({
          title: resolvedTitle !== 'Spotify Track' ? resolvedTitle : String(mp3Res.payload?.title || titleHint),
          artist: resolvedArtist || String(mp3Res.payload?.artist || ''),
          thumbnail: resolvedThumb || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          downloadUrl: mp3Res.downloadUrl,
        })
      }
    }
  }

  return NextResponse.json(
    { error: 'Unable to load audio stream for this track. Please try another version.' },
    { status: 404 }
  )
}
