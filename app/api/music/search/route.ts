import { NextResponse } from 'next/server'

const API_KEY = process.env.CHAMINDU_API_KEY || 'chama_api_9c55e3c6d014abbdf65054f9046a920b'

function formatRealViews(raw: any): string {
  if (typeof raw === 'number' && raw > 0) {
    if (raw >= 1_000_000_000) return `${(raw / 1_000_000_000).toFixed(1)}B views`
    if (raw >= 1_000_000) return `${(raw / 1_000_000).toFixed(1)}M views`
    if (raw >= 1_000) return `${(raw / 1_000).toFixed(1)}K views`
    return `${raw.toLocaleString()} views`
  }

  if (typeof raw === 'string' && raw.trim()) {
    const clean = raw.trim()
    if (/^\d+$/.test(clean)) {
      return formatRealViews(Number(clean))
    }
    return clean.toLowerCase().includes('view') || clean.toLowerCase().includes('play')
      ? clean
      : `${clean} views`
  }

  return ''
}

function cleanArtistFromTitle(title: string, rawArtist: any): string {
  const a = String(rawArtist || '').replace(/-\s*Topic/gi, '').trim()
  if (a && a.toLowerCase() !== 'unknown' && a.toLowerCase() !== 'unknown artist') {
    return a
  }
  if (title.includes(' - ')) {
    const parts = title.split(' - ')
    if (parts[0].length <= 32) return parts[0].trim()
    if (parts[1]?.length <= 32) return parts[1].trim()
  }
  return 'HESHAN OFC Verified Audio'
}

// JSON response එක ඇතුළේ කොතැනක හෝ තියෙන tracks/videos array එක ස්වයංක්‍රීයව සොයාගැනීම
function extractItemsArray(payload: any): any[] {
  if (!payload) return []
  if (Array.isArray(payload)) return payload

  if (typeof payload === 'object') {
    const priorityKeys = ['results', 'result', 'videos', 'items', 'tracks', 'data', 'list']
    for (const key of priorityKeys) {
      if (Array.isArray(payload[key]) && payload[key].length > 0) {
        return payload[key]
      }
    }
    for (const val of Object.values(payload)) {
      if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'object') {
        return val
      }
      if (val && typeof val === 'object') {
        const nested = extractItemsArray(val)
        if (nested.length > 0) return nested
      }
    }
  }
  return []
}

function normalizeItem(item: any, idx: number) {
  const title = String(item?.title || item?.name || item?.videoTitle || 'Unknown Track')

  let url = String(
    item?.url ||
      item?.link ||
      item?.videoUrl ||
      item?.video_url ||
      item?.spotify_url ||
      item?.webpage_url ||
      ''
  ).trim()

  const rawId = String(item?.videoId || item?.video_id || item?.id || '').trim()
  const idMatch = url.match(/(?:v=|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{11})/)
  const videoId = idMatch?.[1] || (rawId.length === 11 ? rawId : rawId || `track_${idx}_${Date.now()}`)

  if (!url && videoId.length === 11) {
    url = `https://www.youtube.com/watch?v=${videoId}`
  }

  const rawAuthor =
    typeof item?.author === 'string'
      ? item.author
      : item?.author?.name ||
        item?.channel?.name ||
        item?.channel ||
        item?.channelName ||
        item?.artist ||
        item?.artists ||
        item?.uploader

  const realViews = formatRealViews(
    item?.views ??
      item?.viewCount ??
      item?.view_count ??
      item?.viewsText ??
      item?.shortViewCount ??
      item?.statistics?.viewCount
  )

  const thumbnail = String(
    item?.thumbnail ||
      item?.image ||
      item?.thumb ||
      item?.cover ||
      (Array.isArray(item?.thumbnails) ? item.thumbnails[item.thumbnails.length - 1]?.url : '') ||
      (videoId.length === 11 ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '')
  )

  const duration = String(
    item?.timestamp ||
      item?.duration?.timestamp ||
      item?.lengthText ||
      (typeof item?.duration === 'string' ? item.duration : '') ||
      ''
  )

  return {
    id: videoId,
    title,
    artist: cleanArtistFromTitle(title, rawAuthor),
    views: realViews || 'YouTube Audio',
    duration,
    thumbnail,
    url,
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = String(searchParams.get('q') || '').trim()

  if (!q) {
    return NextResponse.json({ error: 'Please enter a song name.' }, { status: 400 })
  }

  try {
    let rawList: any[] = []

    // 1. Primary: YouTube Search (Real view counts + direct YouTube URLs)
    try {
      const ytRes = await fetch(
        `https://api.chamindu.site/api/v1/youtube/search?q=${encodeURIComponent(q)}&api_key=${API_KEY}`,
        { cache: 'no-store' }
      )
      if (ytRes.ok) {
        const ytData = await ytRes.json()
        rawList = extractItemsArray(ytData)
      }
    } catch {}

    // 2. Fallback: Spotify Search if YouTube Search returned empty
    if (!rawList.length) {
      try {
        const spRes = await fetch(
          `https://api.chamindu.site/api/v1/spotify/search?q=${encodeURIComponent(q)}&api_key=${API_KEY}`,
          { cache: 'no-store' }
        )
        if (spRes.ok) {
          const spData = await spRes.json()
          rawList = extractItemsArray(spData)
        }
      } catch {}
    }

    const tracks = rawList
      .slice(0, 12)
      .map((item: any, idx: number) => normalizeItem(item, idx))
      .filter((t: any) => Boolean(t.url))

    if (!tracks.length) {
      return NextResponse.json({ error: 'No matching tracks found. Try another keyword.' }, { status: 404 })
    }

    return NextResponse.json({ tracks })
  } catch {
    return NextResponse.json({ error: 'Failed to search tracks. Please try again.' }, { status: 500 })
  }
}
