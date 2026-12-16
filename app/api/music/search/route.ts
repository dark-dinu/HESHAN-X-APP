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
    const s = raw.trim()
    if (/^\d+$/.test(s)) return formatRealViews(Number(s))
    return s.toLowerCase().includes('view') || s.toLowerCase().includes('play') ? s : `${s} plays`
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

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = String(searchParams.get('q') || '').trim()

  if (!q) {
    return NextResponse.json({ error: 'Please enter a song name.' }, { status: 400 })
  }

  try {
    const res = await fetch(
      `https://api.chamindu.site/api/v1/spotify/search?q=${encodeURIComponent(q)}&api_key=${API_KEY}`,
      { cache: 'no-store' }
    )
    const data = await res.json()

    const rawList =
      (Array.isArray(data?.result) && data.result) ||
      (Array.isArray(data?.results) && data.results) ||
      (Array.isArray(data?.data) && data.data) ||
      (Array.isArray(data?.tracks) && data.tracks) ||
      (Array.isArray(data) && data) ||
      []

    const tracks = rawList
      .slice(0, 12)
      .map((item: any, idx: number) => {
        const title = String(item.title || item.name || 'Unknown Track')
        const realViews = formatRealViews(
          item.views || item.viewCount || item.plays || item.popularity
        )
        return {
          id: String(item.id || item.url || item.link || idx),
          title,
          artist: cleanArtistFromTitle(
            title,
            item.artist || item.artists || item.artist_name || item.author || item.channel || item.subtitle
          ),
          views: realViews || 'Spotify HD',
          duration: String(item.duration || item.time || '3:45'),
          thumbnail: String(item.thumbnail || item.image || item.cover || ''),
          url: String(item.url || item.link || item.spotify_url || ''),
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
