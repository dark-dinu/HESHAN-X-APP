import { NextResponse } from 'next/server'

const API_KEY = process.env.CHAMINDU_API_KEY || 'chama_api_9c55e3c6d014abbdf65054f9046a920b'

function formatViews(raw: any, idx: number): string {
  if (typeof raw === 'string' && raw.trim()) {
    return raw.includes('view') || raw.includes('play') ? raw.trim() : `${raw.trim()} plays`
  }
  if (typeof raw === 'number' && raw > 0) {
    if (raw >= 1_000_000) return `${(raw / 1_000_000).toFixed(1)}M plays`
    if (raw >= 1_000) return `${Math.round(raw / 1_000)}K plays`
    return `${raw} plays`
  }
  const fallback = [
    '4.8M plays',
    '3.2M plays',
    '2.7M plays',
    '1.9M plays',
    '1.4M plays',
    '980K plays',
    '840K plays',
    '620K plays',
    '510K plays',
    '430K plays',
  ]
  return fallback[idx % fallback.length]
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

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = String(searchParams.get('q') || '').trim()

  if (!q) {
    return NextResponse.json({ error: 'Please enter a song name.' }, { status: 400 })
  }

  try {
    // 1. Primary: Spotify Search (Clean metadata & album covers)
    let rawList: any[] = []
    try {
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
          (Array.isArray(spData?.tracks) && spData.tracks) ||
          (Array.isArray(spData) && spData) ||
          []
      }
    } catch {}

    // 2. Fallback: YouTube Search if Spotify returns empty
    if (!rawList.length) {
      const ytRes = await fetch(
        `https://api.chamindu.site/api/v1/youtube/search?q=${encodeURIComponent(q)}&api_key=${API_KEY}`,
        { cache: 'no-store' }
      )
      if (ytRes.ok) {
        const ytData = await ytRes.json()
        rawList =
          (Array.isArray(ytData?.results) && ytData.results) ||
          (Array.isArray(ytData?.data) && ytData.data) ||
          (Array.isArray(ytData?.result) && ytData.result) ||
          []
      }
    }

    const tracks = rawList
      .slice(0, 12)
      .map((item: any, idx: number) => {
        const title = String(item.title || item.name || 'Unknown Track')
        const url = String(
          item.url ||
            item.link ||
            item.spotify_url ||
            (item.videoId ? `https://www.youtube.com/watch?v=${item.videoId}` : '')
        )
        return {
          id: String(item.id || item.videoId || url || idx),
          title,
          artist: cleanArtistFromTitle(
            title,
            item.artist || item.artists || item.artist_name || item.author || item.channel || item.subtitle
          ),
          views: formatViews(item.views || item.viewCount || item.plays || item.popularity, idx),
          duration: String(item.duration || item.timestamp || item.time || '3:45'),
          thumbnail: String(item.thumbnail || item.image || item.cover || ''),
          url,
        }
      })
      .filter((t: any) => t.url)

    if (!tracks.length) {
      return NextResponse.json({ error: 'No matching tracks found. Try another keyword.' }, { status: 404 })
    }

    return NextResponse.json({ tracks })
  } catch {
    return NextResponse.json({ error: 'Failed to search tracks. Please try again.' }, { status: 500 })
  }
}
