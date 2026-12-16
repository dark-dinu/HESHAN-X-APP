import { NextRequest, NextResponse } from 'next/server'
import * as mongoModule from '@/lib/mongodb'
import MusicTrend from '@/models/MusicTrend'

async function ensureDb() {
  const fn =
    (mongoModule as any).default ||
    (mongoModule as any).connectDB ||
    (mongoModule as any).dbConnect ||
    (mongoModule as any).connectToDatabase
  if (typeof fn === 'function') {
    await fn()
  }
}

// වැඩිපුරම සර්ච් කරපු සහ අහපු සින්දු ලබාගැනීම (GET)
export async function GET() {
  try {
    await ensureDb()
    const topTracks = await MusicTrend.find({})
      .sort({ searchCount: -1, playCount: -1, updatedAt: -1 })
      .limit(20)
      .lean()

    const formatted = topTracks.map((item: any) => ({
      id: item.trackId,
      title: item.title,
      artist: item.artist,
      thumbnail: item.thumbnail,
      duration: item.duration,
      views: `${(item.searchCount || 1) + (item.playCount || 0)} site plays`,
      url: item.url,
      searchCount: item.searchCount || 1,
    }))

    return NextResponse.json({ tracks: formatted })
  } catch (err) {
    console.error('Music trending GET error:', err)
    return NextResponse.json({ tracks: [] })
  }
}

// කෙනෙක් සින්දුවක් Search කළාම හෝ Play කළාම MongoDB එකේ Count එක වැඩි කිරීම (POST)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { action, track, tracks } = body
    await ensureDb()

    if (action === 'record_search' && Array.isArray(tracks) && tracks.length > 0) {
      // Search results වලින් මුල් සින්දු 3 Trending database එකට එකතු කිරීම
      const top3 = tracks.slice(0, 3)
      for (const t of top3) {
        if (!t?.id || !t?.url || !t?.title) continue
        await MusicTrend.findOneAndUpdate(
          { trackId: String(t.id) },
          {
            $set: {
              title: t.title,
              artist: t.artist || 'HESHAN OFC Audio',
              thumbnail: t.thumbnail || '',
              duration: t.duration || '',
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
      await MusicTrend.findOneAndUpdate(
        { trackId: String(track.id) },
        {
          $set: {
            title: track.title || 'Unknown Track',
            artist: track.artist || 'HESHAN OFC Audio',
            thumbnail: track.thumbnail || '',
            duration: track.duration || '',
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
