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
    // ඉලක්කම් විතරක් string එකක් විදිහට ආවොත් (උදා: "1450200")
    if (/^\d+$/.test(clean)) {
      return formatRealViews(Number(clean))
    }
    return clean.toLowerCase().includes('view') ? clean : `${clean} views`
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

function normalizeYoutubeItem(item: any, idx: number) {
  const title = String(item.title || item.name || 'Unknown Track')
  const url = String(
    item.url ||
      item.link ||
      item.videoUrl ||
      (item.videoId ? `https://www.youtube.com/watch?v=${item.videoId}` : '')
  )

  const idMatch = url.match(/(?:v=|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{11})/)
  const videoId = String(item.videoId || idMatch?.[1] || item.id || idx)

  const rawAuthor =
    typeof item.author === 'string'
      ? item.author
      : item.author?.name || item.channel || item.channelName || item.artist

  const realViews = formatRealViews(
    item.views ?? item.viewCount ?? item.view_count ?? item.viewsText ?? item.statistics?.viewCount
  )

  const thumbnail = String(
    item.thumbnail ||
      item.image ||
      item.thumb ||
      (Array.isArray(item.thumbnails) ? item.thumbnails[item.thumbnails.length - 1]?.url : '') ||
      (videoId.length === 11 ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '')
  )

  return {
    id: videoId,
    title,
    artist: cleanArtistFromTitle(title, rawAuthor),
    views: realViews || 'YouTube Audio',
    duration: String(item.timestamp || item.duration?.timestamp || item.duration || ''),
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
    // 1. Primary: YouTube Search (Returns real video view counts)
    const ytRes = await fetch(
      `https://api.chamindu.site/api/v1/youtube/search?q=${encodeURIComponent(q)}&api_key=${API_KEY}`,
      { cache: 'no-store' }
    )

    let rawList: any[] = []
    if (ytRes.ok) {
      const ytData = await ytRes.json()
      rawList =
        (Array.isArray(ytData?.results) && ytData.results) ||
        (Array.isArray(ytData?.data?.results) && ytData.data.results) ||
        (Array.isArray(ytData?.data) && ytData.data) ||
        (Array.isArray(ytData?.result) && ytData.result) ||
        (Array.isArray(ytData?.videos) && ytData.videos) ||
        []
    }

    // 2. Fallback: Spotify Search if YouTube Search fails
    if (!rawList.length) {
      const spRes = await fetch(
        `https://api.chamindu.site/api/v1/spotify/search?q=${encodeURIComponent(q)}&api_key=${API_KEY}`,
        { cache: 'no-store' }
      )
      if (spRes.ok) {
        const spData = await spRes.json()
        rawList =
          (Array.isArray(spData?.result) && spData.result) ||
          (Array.isArray(spData?.results) && spData.results) ||
          (Array.isArray(spData?.data) && spData.data) ||
          []
      }
    }

    const tracks = rawList
      .slice(0, 12)
      .map((item: any, idx: number) => normalizeYoutubeItem(item, idx))
      .filter((t: any) => t.url)

    if (!tracks.length) {
      return NextResponse.json({ error: 'No matching tracks found. Try another keyword.' }, { status: 404 })
    }

    return NextResponse.json({ tracks })
  } catch {
    return NextResponse.json({ error: 'Failed to search tracks. Please try again.' }, { status: 500 })
  }
}
