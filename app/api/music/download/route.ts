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
  const timer = setTimeout(() => controller.abort(), 16000)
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

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const rawUrl = String(searchParams.get('url') || '').trim()
  const titleHint = String(searchParams.get('title') || '').trim()
  const artistHint = String(searchParams.get('artist') || '').trim()
  const quality = String(searchParams.get('quality') || '320kbps').trim()

  if (!rawUrl) {
    return NextResponse.json({ error: 'Track URL is required.' }, { status: 400 })
  }

  // Exact video link only — never swaps to a wrong song!
  let res = await fetchMp3(rawUrl, quality)
  if (!res.ok && quality !== '128kbps') {
    res = await fetchMp3(rawUrl, '128kbps')
  }

  if (!res.ok || !res.downloadUrl) {
    return NextResponse.json(
      { error: 'Unable to load this audio stream. Please try another version from the list.' },
      { status: 404 }
    )
  }

  const idMatch = rawUrl.match(/(?:v=|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{11})/)
  const fallbackThumb = idMatch?.[1] ? `https://i.ytimg.com/vi/${idMatch[1]}/hqdefault.jpg` : ''

  return NextResponse.json({
    title: titleHint || String(res.payload?.title || 'HESHAN OFC Audio'),
    artist: artistHint || String(res.payload?.artist || res.payload?.author || 'HESHAN OFC Studio'),
    thumbnail: fallbackThumb || String(res.payload?.thumbnail || ''),
    downloadUrl: res.downloadUrl,
  })
}
