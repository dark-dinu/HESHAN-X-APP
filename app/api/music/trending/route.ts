import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import MusicTrend from '@/models/MusicTrend'

const TrendModel = MusicTrend as any

export async function GET() {
  try {
    await connectDB()
    const topTracks = await TrendModel.find({})
      .sort({ searchCount: -1, playCount: -1, updatedAt: -1 })
      .limit(20)
      .lean()

    const formatted = topTracks.map((item: any) => ({
      id: item.trackId,
      title: item.title,
      artist: item.artist,
      thumbnail: item.thumbnail,
      duration: item.duration,
      views: item.views || `${(item.searchCount || 1) + (item.playCount || 0)} site plays`,
      url: item.url,
      searchCount: item.searchCount || 1,
    }))

    return NextResponse.json({ tracks: formatted })
  } catch (err) {
    console.error('Music trending GET error:', err)
    return NextResponse.json({ tracks: [] })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { action, track, tracks } = body
    await connectDB()

    if (action === 'record_search' && Array.isArray(tracks) && tracks.length > 0) {
      const top3 = tracks.slice(0, 3)
      for (const t of top3) {
        if (!t?.id || !t?.url || !t?.title) continue
        await TrendModel.findOneAndUpdate(
          { trackId: String(t.id) },
          {
            $set: {
              title: t.title,
              artist: t.artist || 'HESHAN OFC Audio',
              thumbnail: t.thumbnail || '',
              duration: t.duration || '',
              ...(t.views && t.views !== 'YouTube Audio' ? { views: t.views } : {}),
              url: t.url,
            },
            $inc: { searchCount: 1 },
          },
          { upsert: true, new: true }
        )
      }
      return NextResponse.json({ ok: true })
    }

    if (action === 'record_play' && track?.id && track?.url) {
      await TrendModel.findOneAndUpdate(
        { trackId: String(track.id) },
        {
          $set: {
            title: track.title || 'Unknown Track',
            artist: track.artist || 'HESHAN OFC Audio',
            thumbnail: track.thumbnail || '',
            duration: track.duration || '',
            ...(track.views && track.views !== 'YouTube Audio' ? { views: track.views } : {}),
            url: track.url,
          },
          $inc: { playCount: 1, searchCount: 1 },
        },
        { upsert: true, new: true }
      )
      return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ ok: false }, { status: 400 })
  } catch (err) {
    console.error('Music trending POST error:', err)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
