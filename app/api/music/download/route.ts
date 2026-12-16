import { NextResponse } from 'next/server'

const API_KEY = 'chama_api_9c55e3c6d014abbdf65054f9046a920b'
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function extractAudioUrl(obj: any, depth = 0): string {
  if (!obj || depth > 6) return ''
  if (typeof obj === 'string') {
    const s = obj.trim()
    if (
      s.startsWith('http') &&
      !s.includes('open.spotify.com') &&
      !s.includes('youtube.com/watch') &&
      !s.includes('youtu.be/') &&
      !s.includes('ytimg.com') &&
      !s.includes('api.chamindu.site') &&
      !s.match(/\.(jpg|jpeg|png|webp|gif|html)(\?|$)/i)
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
      'dl',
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

async function fetchMp3(ytUrl: string, quality: string) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 14000)
  try {
    const res = await fetch(
      `https://api.chamindu.site/api/v1/youtube/mp3?url=${encodeURIComponent(ytUrl)}&quality=${encodeURIComponent(quality)}&api_key=${API_KEY}`,
      {
        cache: 'no-store',
        signal: controller.signal,
        headers: { 'User-Agent': UA, Accept: 'application/json' },
      }
    )
    const data = await res.json().catch(() => ({}))
    const payload = data?.result || data?.data || data
    const downloadUrl = extractAudioUrl(payload)
    return { ok: Boolean(downloadUrl), payload, downloadUrl }
  } catch {
    return { ok: false, payload: {}, downloadUrl: '' }
  } finally {
    clearTimeout(timer)
  }
}

// Same song title එකේ වෙනත් unrestricted video IDs සොයාගැනීම (Fallback)
async function findSameSongVideoIds(title: string, excludeId: string): Promise<string[]> {
  try {
    const cleanTitle = title.replace(/\(Official.*?\)|\[Official.*?\]/gi, '').trim()
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(`${cleanTitle} lyrics audio`)}&sp=EgIQAQ%253D%253D`,
      { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, cache: 'no-store' }
    )
    const html = await res.text()
    const matches = [...html.matchAll(/"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})"/g)]
    const ids: string[] = []
    for (const m of matches) {
      if (m[1] && m[1] !== excludeId && !ids.includes(m[1])) {
        ids.push(m[1])
      }
      if (ids.length >= 2) break
    }
    return ids
  } catch {
    return []
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const rawUrl = String(searchParams.get('url') || '').trim()
  const titleHint = String(searchParams.get('title') || '').trim()
  const artistHint = String(searchParams.get('artist') || '').trim()
  const quality = String(searchParams.get('quality') || '320kbps').trim()

  if (!rawUrl) {
    return NextResponse.json({ error: 'Track URL is required.' }, { status: 400 })
  }

  const idMatch = rawUrl.match(/(?:v=|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{11})/)
  const clickedVideoId = idMatch?.[1] || ''

  // 1. Try the exact clicked video first (320kbps then 128kbps)
  let res = await fetchMp3(rawUrl, quality)
  if (!res.ok && quality !== '128kbps') {
    res = await fetchMp3(rawUrl, '128kbps')
  }

  // 2. If the clicked video is DRM/Topic restricted, try the same song's lyric/audio upload
  if ((!res.ok || !res.downloadUrl) && titleHint) {
    const altIds = await findSameSongVideoIds(titleHint, clickedVideoId)
    for (const altId of altIds) {
      const altUrl = `https://www.youtube.com/watch?v=${altId}`
      res = await fetchMp3(altUrl, quality)
      if (!res.ok && quality !== '128kbps') {
        res = await fetchMp3(altUrl, '128kbps')
      }
      if (res.ok && res.downloadUrl) break
    }
  }

  // 3. Last resort: Try Chamindu Spotify download by exact song title
  if ((!res.ok || !res.downloadUrl) && titleHint) {
    try {
      const spRes = await fetch(
        `https://api.chamindu.site/api/v1/spotify/download?q=${encodeURIComponent(titleHint)}&quality=${encodeURIComponent(quality)}&api_key=${API_KEY}`,
        { cache: 'no-store', headers: { 'User-Agent': UA } }
      )
      const spData = await spRes.json().catch(() => ({}))
      const spUrl = extractAudioUrl(spData)
      if (spUrl) {
        res = { ok: true, payload: spData, downloadUrl: spUrl }
      }
    } catch {}
  }

  if (!res.ok || !res.downloadUrl) {
    return NextResponse.json(
      { error: 'Unable to load this audio stream. Please try another version from the list.' },
      { status: 404 }
    )
  }

  const fallbackThumb = clickedVideoId ? `https://i.ytimg.com/vi/${clickedVideoId}/hqdefault.jpg` : ''

  return NextResponse.json({
    title: titleHint || String(res.payload?.title || 'HESHAN OFC Audio'),
    artist: artistHint || String(res.payload?.artist || res.payload?.author || 'HESHAN OFC Studio'),
    thumbnail: fallbackThumb || String(res.payload?.thumbnail || ''),
    downloadUrl: res.downloadUrl,
  })
}
