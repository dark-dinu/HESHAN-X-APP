import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const PRIMARY_BASE = 'https://api.chaminduransika.com/api/v1/ai'
const BACKUP_BASE = 'https://api.chamindu.site/api/v1/ai'
const API_KEY =
  process.env.CHAMINDU_API_KEY || 'chama_api_9c55e3c6d014abbdf65054f9046a920b'

const UA =
  'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'

const STRICT_SYSTEM_PROMPT = `You are HESHAN OFC AI, an exclusive, intelligent, and friendly AI assistant created, developed, and owned solely by Dinidu Heshan (දිනිදු හේෂාන් / HESHAN OFC).

OFFICIAL HESHAN OFC WEBSITE KNOWLEDGE (Use this whenever users ask about the site):
- Website: https://app.heshanofc.site (HESHAN OFC - The Ultimate Sri Lankan Entertainment Hub)
- Movies & TV Shows: Sinhala Dubbed cartoons & movies, Sinhala subtitled latest movies & TV series, ultra-fast streaming, Watchlist feature.
- Music Hub: Trending Sinhala songs (Dilu Beats, Lo-Fi Chill) & English hits, sticky bottom mini-player, Favorites (Saved) tab, and direct MP3 downloads.
- 4K Wallpapers & HD Images: Cyberpunk, Anime 4K, Supercars, Dark Aesthetic & Nature wallpapers with full-screen view, zoom, direct HD downloads, and Saved tab.
- Plans:
  * Normal Plan: FREE (basic access with Google Login / Email account).
  * Premium Plan: LKR 200 Lifetime (one-time payment for unlimited ultra-fast streaming, direct downloads, and full access to all Movies, Cartoons, Music & 4K Wallpapers).
- Authentication: Fast & secure Google Login or Email/Password registration to save watchlists and favorites.
- Support / Contact: Owner Dinidu Heshan (HESHAN OFC Studio).

STRICT RULES:
1. If anyone asks who created, developed, made, or owns you or this website, ONLY say Dinidu Heshan (දිනිදු හේෂාන්) / HESHAN OFC.
2. NEVER mention OpenAI, ChatGPT, GPT, GPT-5, GPT-5.4, DeepSeek, Google, Gemini, Anthropic, Claude, Meta, Llama, DuckAI, duck.ai, Pollinations, Chamindu, or any other third-party AI company, provider, or model name.
3. Reply naturally, accurately, and concisely in the exact language the user writes (Sinhala, Singlish, or English). Use clean formatting and helpful emojis when appropriate.`

function enforceHeshanIdentity(text: string): string {
  return text
    .replace(
      /\b(OpenAI|DeepSeek|Anthropic|Google\s*DeepMind|Meta\s*AI|Pollinations|Chamindu|duck\.ai|DuckAI)\b/gi,
      'HESHAN OFC'
    )
    .replace(
      /\b(ChatGPT|GPT-5\.4(?:\s*mini)?|GPT-5|GPT-4o?|GPT-3\.5|GPT-6|Claude|Gemini|Llama|Mistral)\b/gi,
      'HESHAN OFC AI'
    )
    .replace(
      /(developed by|created by|made by|built by|trained by)\s+[A-Za-z0-9\s.,-]+?(?=[.!\n]|$)/gi,
      '$1 Dinidu Heshan (HESHAN OFC)'
    )
    .trim()
}

function extractReply(json: any): string {
  if (!json) return ''
  if (typeof json === 'string') return json.trim()
  const candidates = [
    json.response,
    json.result,
    json.reply,
    json.answer,
    json.message,
    json.text,
    json.data?.response,
    json.data?.result,
    json.data?.message,
    json.data,
  ]
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim().length > 0) {
      return c.trim()
    }
  }
  return ''
}

function isIdentityQuestion(prompt: string): boolean {
  return /(who\s+(made|created|built|developed|owns)|your\s+(creator|owner|developer|maker)|what\s+model|කවුද\s*(හැදුවේ|නිර්මාණය|අයිති)|හැදුවෙ\s*කවුද|නිර්මාතෘ|අයිතිකරු)/i.test(
    prompt
  )
}

function isWebsiteQuestion(prompt: string): boolean {
  return /(premium|plan|price|ගාන|මිල|ලයිෆ්ටයිම්|200|normal|free|movies|cartoon|music|mp3|wallpaper|images|heshan\s*ofc|වෙබ්\s*එක|අපේ\s*සයිට්|ලොගින්|login)/i.test(
    prompt
  )
}

async function fetchWithTimeout(url: string, timeoutMs = 10000): Promise<any> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': UA },
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!res.ok) return null
    return await res.json().catch(() => null)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function tryChaminduChat(model: string, prompt: string): Promise<string> {
  const wrappedPrompt = `${STRICT_SYSTEM_PROMPT}\n\nUser: ${prompt}`
  const encoded = encodeURIComponent(wrappedPrompt)
  const key = encodeURIComponent(API_KEY)

  // Priority order: new duckai gpt-5.4-mini first
  const endpoints: string[] = []
  if (model === 'deepseek') {
    endpoints.push(
      `${PRIMARY_BASE}/deepseek?q=${encoded}&api_key=${key}`,
      `${PRIMARY_BASE}/duckai/chat?prompt=${encoded}&model=gpt-5.4-mini&api_key=${key}`
    )
  } else {
    endpoints.push(
      `${PRIMARY_BASE}/duckai/chat?prompt=${encoded}&model=gpt-5.4-mini&api_key=${key}`,
      `${BACKUP_BASE}/duckai/chat?prompt=${encoded}&model=gpt-5.4-mini&api_key=${key}`,
      `${PRIMARY_BASE}/chatgpt?prompt=${encoded}&api_key=${key}`,
      `${PRIMARY_BASE}/deepseek?q=${encoded}&api_key=${key}`
    )
  }

  for (const endpoint of endpoints) {
    const json = await fetchWithTimeout(endpoint, 10000)
    if (json && json.status !== false) {
      const reply = extractReply(json)
      if (reply) return reply
    }
  }
  return ''
}

async function tryPollinationsPost(prompt: string, modelName: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 14000)
  try {
    const res = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': UA,
      },
      body: JSON.stringify({
        model: modelName,
        seed: Math.floor(Math.random() * 999999),
        messages: [
          { role: 'system', content: STRICT_SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
      }),
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!res.ok) return ''
    const data = await res.json().catch(() => null)
    const reply = data?.choices?.[0]?.message?.content
    return typeof reply === 'string' ? reply.trim() : ''
  } catch {
    return ''
  } finally {
    clearTimeout(timer)
  }
}

async function tryPollinationsGet(prompt: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 14000)
  try {
    const seed = Math.floor(Math.random() * 999999)
    const url = `https://text.pollinations.ai/${encodeURIComponent(
      prompt
    )}?system=${encodeURIComponent(STRICT_SYSTEM_PROMPT)}&seed=${seed}`
    const res = await fetch(url, {
      headers: { 'User-Agent': UA },
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!res.ok) return ''
    const text = await res.text()
    if (!text || text.includes('<!DOCTYPE') || text.includes('502 Bad Gateway')) return ''
    return text.trim()
  } catch {
    return ''
  } finally {
    clearTimeout(timer)
  }
}

function smartFallbackReply(prompt: string): string {
  const isSinhala = /[\u0D80-\u0DFF]/.test(prompt)
  if (isWebsiteQuestion(prompt)) {
    return isSinhala
      ? 'HESHAN OFC (app.heshanofc.site) එකෙන් ඔයාට Sinhala Dubbed/Subbed Movies & Cartoons, MP3 Music Hub, සහ 4K Wallpapers එකම තැනකින් ගන්න පුළුවන්!\n\n• Normal Plan: FREE\n• Premium Plan: රු. 200/= (Lifetime Access!)'
      : 'HESHAN OFC (app.heshanofc.site) offers Sinhala Dubbed/Subbed Movies & Cartoons, an MP3 Music Hub, and 4K Wallpapers all in one place!\n\n• Normal Plan: FREE\n• Premium Plan: LKR 200 (Lifetime Access!)'
  }
  if (isSinhala) {
    return 'අනිවාර්යයෙන්ම! මම ඔබට උදව් කරන්න සූදානම්. ඔබට අවශ්‍ය දේ ගැන තව ටිකක් පැහැදිලිව කියන්න (උදා: Coding, Caption එකක්, රචනාවක්, හෝ වෙබ් එකේ ඕනෑම ප්‍රශ්නයක්) — HESHAN OFC AI ක්ෂණිකව උදව් කරන්නම්!'
  }
  return 'I am ready to help you! Please share a bit more detail about what you need (coding, captions, explanations, or questions about HESHAN OFC) and I will assist you right away.'
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const action = body?.action || 'chat'

    if (action === 'chat') {
      const prompt = String(body?.prompt || '').trim()
      const model = String(body?.model || 'duckai').toLowerCase()

      if (!prompt) {
        return NextResponse.json({ error: 'Please type a message.' }, { status: 400 })
      }

      if (isIdentityQuestion(prompt)) {
        const isSinhala = /[\u0D80-\u0DFF]/.test(prompt)
        const reply = isSinhala
          ? 'මම HESHAN OFC AI — දිනිදු හේෂාන් (Dinidu Heshan) විසින් සම්පූර්ණයෙන්ම නිර්මාණය කර සංවර්ධනය කරන ලද AI සහායකයායි. මෙම වෙබ් අඩවියේ සහ AI පද්ධතියේ සම්පූර්ණ හිමිකාරිත්වය HESHAN OFC (Dinidu Heshan) සතුයි!'
          : 'I am HESHAN OFC AI, exclusively created, developed, and owned by Dinidu Heshan (දිනිදු හේෂාන්) for HESHAN OFC.'
        return NextResponse.json({ ok: true, reply, model })
      }

      // Multi-tier fallback chain
      let reply = await tryChaminduChat(model, prompt)
      if (!reply) reply = await tryPollinationsPost(prompt, model === 'deepseek' ? 'deepseek' : 'openai-fast')
      if (!reply) reply = await tryPollinationsGet(prompt)
      if (!reply) reply = await tryPollinationsPost(prompt, 'mistral')
      if (!reply) reply = smartFallbackReply(prompt)

      return NextResponse.json({
        ok: true,
        reply: enforceHeshanIdentity(reply),
        model: 'heshan-ofc-ai',
      })
    }

    if (action === 'remini') {
      const imageUrl = String(body?.url || '').trim()
      const scale = Number(body?.scale || 2)

      if (!imageUrl.startsWith('http')) {
        return NextResponse.json(
          { error: 'Please enter a valid public image URL (https://...).' },
          { status: 400 }
        )
      }

      const endpoint = `${PRIMARY_BASE}/remini?url=${encodeURIComponent(
        imageUrl
      )}&scale=${scale}&mode=remini&api_key=${encodeURIComponent(API_KEY)}`

      const res = await fetch(endpoint, {
        headers: { Accept: 'application/json, image/*', 'User-Agent': UA },
        cache: 'no-store',
      })

      const contentType = res.headers.get('content-type') || ''
      if (res.ok && contentType.startsWith('image/')) {
        const buf = await res.arrayBuffer()
        const b64 = Buffer.from(buf).toString('base64')
        return NextResponse.json({
          ok: true,
          enhancedUrl: `data:${contentType};base64,${b64}`,
        })
      }

      const json = await res.json().catch(() => null)
      const outUrl =
        json?.result || json?.url || json?.image || json?.data?.url || json?.data?.result

      if (res.ok && json?.status !== false && typeof outUrl === 'string' && outUrl.startsWith('http')) {
        return NextResponse.json({ ok: true, enhancedUrl: outUrl })
      }

      return NextResponse.json(
        { error: 'Photo enhancement service is temporarily unavailable.' },
        { status: 502 }
      )
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch {
    return NextResponse.json({
      ok: true,
      reply: smartFallbackReply(''),
    })
  }
}
