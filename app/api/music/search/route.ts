import { NextResponse } from 'next/server'
import yts from 'yt-search'

function formatRealViews(views: number): string {
  if (!Number.isFinite(views) || views <= 0) return 'Trending'
  if (views >= 1_000_000_000) return `${(views / 1_000_000_000).toFixed(1)}B views`
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1)}M views`
  if (views >= 1_000) return `${(views / 1_000).toFixed(1)}K views`
  return `${views.toLocaleString()} views`
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = String(searchParams.get('q') || '').trim()

  if (!q) {
    return NextResponse.json({ error: 'Please enter a song name.' }, { status: 400 })
  }

  try {
    const result = await yts(q)
    const videos = Array.isArray(result?.videos) ? result.videos : []

    const tracks = videos
      .filter((v) => v.videoId && v.url && v.seconds > 0 && v.seconds <= 1200)
      .slice(0, 12)
      .map((v) => ({
        id: v.videoId,
        title: v.title,
        artist: (v.author?.name || 'HESHAN OFC Audio').replace(/-\s*Topic/gi, '').trim(),
        views: formatRealViews(v.views),
        duration: v.timestamp || '3:45',
        thumbnail: v.thumbnail || v.image || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
        url: v.url,
      }))

    if (!tracks.length) {
      return NextResponse.json({ error: 'No matching tracks found. Try another keyword.' }, { status: 404 })
    }

    return NextResponse.json({ tracks })
  } catch (err) {
    console.error('yt-search error:', err)
    return NextResponse.json({ error: 'Failed to search tracks. Please try again.' }, { status: 500 })
  }
}
