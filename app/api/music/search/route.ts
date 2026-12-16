import { NextResponse } from 'next/server'

const API_KEY = 'chama_api_9c55e3c6d014abbdf65054f9046a920b'
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function formatNumericViews(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return ''
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B views`
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M views`
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K views`
  return `${num.toLocaleString()} views`
}

function cleanArtistFromTitle(title: string, rawArtist: any): string {
  const a = String(rawArtist || '').trim()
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

// YouTube search HTML එකේ ytInitialData වලින් සැබෑ viewCountText ලබාගැනීම
async function fetchRealYoutubeViews(title: string, artist: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3500)
  try {
    const cleanArtist = artist === 'HESHAN OFC Verified Audio' ? '' : artist
    const q = `${title} ${cleanArtist}`.trim()
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
      {
        headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
        signal: controller.signal,
        cache: 'no-store',
      }
    )
    if (!res.ok) return ''
    const html = await res.text()

    // 1. viewCountText simpleText (e.g. "1,649,926 views")
    const simpleMatch = html.match(/"viewCountText":\{"simpleText":"([\d,]+)\s+views"\}/)
    if (simpleMatch?.[1]) {
      const numeric = Number(simpleMatch[1].replace(/,/g, ''))
      return formatNumericViews(numeric) || `${simpleMatch[1]} views`
    }

    // 2. shortViewCountText (e.g. "4.8M views")
    const shortMatch = html.match(/"shortViewCountText":\{"accessibility":\{"accessibilityData":\{"label":"([^"]+)"\}\}/)
    if (shortMatch?.[1]) {
      return shortMatch[1].trim()
    }

    return ''
  } catch {
    return ''
  } finally {
    clearTimeout(timer)
  }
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

    const baseTracks = rawList
      .slice(0, 10)
      .map((item: any, idx: number) => {
        const title = String(item.title || item.name || 'Unknown Track')
        const artist = cleanArtistFromTitle(
          title,
          item.artist || item.artists || item.artist_name || item.author || item.channel || item.subtitle
        )
        const rawViews = item.views || item.viewCount || item.plays
        let apiViews = ''
        if (typeof rawViews === 'number' && rawViews > 0) {
          apiViews = formatNumericViews(rawViews)
        } else if (typeof rawViews === 'string' && rawViews.trim()) {
          apiViews = rawViews.includes('view') || rawViews.includes('play') ? rawViews.trim() : `${rawViews.trim()} plays`
        }

        return {
          id: String(item.id || item.url || item.link || idx),
          title,
          artist,
          apiViews,
          popularity: typeof item.popularity === 'number' ? item.popularity : 0,
          duration: String(item.duration || item.time || '3:45'),
          thumbnail: String(item.thumbnail || item.image || item.cover || ''),
          url: String(item.url || item.link || item.spotify_url || ''),
        }
      })
      .filter((t: any) => t.url)

    if (!baseTracks.length) {
      return NextResponse.json({ error: 'No matching tracks found. Try another keyword.' }, { status: 404 })
    }

    // සියලුම tracks වලට එකවර Real Views ගාන ලබාගැනීම
    const tracks = await Promise.all(
      baseTracks.map(async (t: any) => {
        let views = t.apiViews
        if (!views) {
          views = await fetchRealYoutubeViews(t.title, t.artist)
        }
        if (!views && t.popularity > 0) {
          views = `${t.popularity}% Popularity`
        }
        return {
          id: t.id,
          title: t.title,
          artist: t.artist,
          views: views || 'Spotify HD',
          duration: t.duration,
          thumbnail: t.thumbnail,
          url: t.url,
        }
      })
    )

    return NextResponse.json({ tracks })
  } catch {
    return NextResponse.json({ error: 'Failed to search tracks. Please try again.' }, { status: 500 })
  }
}
