import { NextResponse } from 'next/server'

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function extractYtInitialData(html: string): any {
  const markers = ['var ytInitialData = ', 'window["ytInitialData"] = ', 'ytInitialData = ']
  for (const marker of markers) {
    const start = html.indexOf(marker)
    if (start === -1) continue
    const jsonStart = html.indexOf('{', start + marker.length)
    if (jsonStart === -1) continue

    let depth = 0
    let inStr = false
    let escape = false
    for (let i = jsonStart; i < html.length; i++) {
      const ch = html[i]
      if (inStr) {
        if (escape) escape = false
        else if (ch === '\\') escape = true
        else if (ch === '"') inStr = false
        continue
      }
      if (ch === '"') {
        inStr = true
        continue
      }
      if (ch === '{') depth++
      else if (ch === '}') {
        depth--
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(jsonStart, i + 1))
          } catch {
            break
          }
        }
      }
    }
  }
  return null
}

function collectVideoRenderers(node: any, out: any[] = []) {
  if (!node || typeof node !== 'object' || out.length >= 16) return out
  if (node.videoRenderer && node.videoRenderer.videoId) {
    out.push(node.videoRenderer)
    return out
  }
  if (Array.isArray(node)) {
    for (const item of node) collectVideoRenderers(item, out)
  } else {
    for (const val of Object.values(node)) collectVideoRenderers(val, out)
  }
  return out
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = String(searchParams.get('q') || '').trim()

  if (!q) {
    return NextResponse.json({ error: 'Please enter a song name.' }, { status: 400 })
  }

  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgIQAQ%253D%253D`,
      {
        headers: {
          'User-Agent': UA,
          'Accept-Language': 'en-US,en;q=0.9',
        },
        cache: 'no-store',
      }
    )

    const html = await res.text()
    const data = extractYtInitialData(html)
    const renderers = collectVideoRenderers(data)

    const seen = new Set<string>()
    const tracks = []

    for (const v of renderers) {
      const id = String(v.videoId || '')
      if (!id || seen.has(id)) continue
      seen.add(id)

      const title =
        v.title?.runs?.map((r: any) => r.text).join('') ||
        v.title?.simpleText ||
        'Unknown Track'

      const rawArtist =
        v.ownerText?.runs?.[0]?.text ||
        v.longBylineText?.runs?.[0]?.text ||
        'HESHAN OFC Audio'
      const artist = rawArtist.replace(/-\s*Topic/gi, '').trim()

      const duration =
        v.lengthText?.simpleText ||
        v.thumbnailOverlays?.[0]?.thumbnailOverlayTimeStatusRenderer?.text?.simpleText ||
        '3:45'

      // Skip long 1-hour mixes/podcasts (> 20 mins)
      const parts = duration.split(':').map(Number)
      if (parts.length === 3 || (parts.length === 2 && parts[0] > 20)) continue

      const rawViews =
        v.shortViewCountText?.simpleText ||
        v.viewCountText?.simpleText ||
        'Trending'

      tracks.push({
        id,
        title,
        artist,
        views: rawViews,
        duration,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        url: `https://www.youtube.com/watch?v=${id}`,
      })

      if (tracks.length >= 12) break
    }

    if (!tracks.length) {
      return NextResponse.json({ error: 'No matching tracks found. Try another keyword.' }, { status: 404 })
    }

    return NextResponse.json({ tracks })
  } catch {
    return NextResponse.json({ error: 'Failed to search tracks. Please try again.' }, { status: 500 })
  }
}
