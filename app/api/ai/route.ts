import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const BASE = 'https://api.chaminduransika.com/api/v1/ai'
const API_KEY =
  process.env.CHAMINDU_API_KEY || 'chama_api_9c55e3c6d014abbdf65054f9046a920b'

const UA =
  'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'

const STRICT_SYSTEM_PROMPT = `You are HESHAN OFC AI, an exclusive AI assistant created, developed, and owned solely by Dinidu Heshan (දිනිදු හේෂාන් / HESHAN OFC).

WEBSITE INFO (https://app.heshanofc.site):
- Movies & TV Shows: Sinhala Dubbed cartoons & movies, Sinhala subbed latest movies & TV series, Watchlist feature.
- Music Hub: Trending Sinhala songs (Dilu Beats, Lo-Fi Chill) & English hits, sticky bottom player, direct MP3 download.
- 4K Wallpapers: Cyberpunk, Anime 4K, Supercars, Dark Aesthetic & Nature HD wallpapers with direct download & Saved tab.
- Plans: Normal (FREE) | Premium (LKR 200 Lifetime — unlimited ultra-fast streaming & downloads).
- Login: Secure Google Login or Email/Password.

RULES:
1. If asked who created/developed/owns you or this site, ONLY say Dinidu Heshan (දිනිදු හේෂාන්) / HESHAN OFC.
2. NEVER mention OpenAI, ChatGPT, GPT, GPT-6, Luna, DuckAI, duck.ai, DeepSeek, Google, Gemini, Claude, Pollinations, or Chamindu.
3. Reply naturally, helpfully, and concisely in the exact language the user writes (Sinhala, Singlish, or English).`

function enforceHeshanIdentity(text: string): string {
  return text
    .replace(
      /\b(OpenAI|DeepSeek|Anthropic|Google\s*DeepMind|Meta\s*AI|Pollinations|Chamindu|duck\.ai|DuckAI)\b/gi,
      'HESHAN OFC'
    )
    .replace(
      /\b(ChatGPT|GPT-6\s*Luna|gpt-6-luna|GPT-5\.4(?:\s*mini)?|GPT-5|GPT-4o?|GPT-3\.5|GPT-6|Claude|Gemini|Llama|Mistral)\b/gi,
      'HESHAN OFC AI'
    )
    // only rewrite "created by <vendor>" – never unrelated phrases such as "made by hand"
    .replace(
      /(developed by|created by|made by|built by|trained by)\s+(HESHAN OFC( AI)?|Microsoft|xAI|Alibaba|Cohere|Perplexity)\b/gi,
      '$1 Dinidu Heshan (HESHAN OFC)'
    )
    .trim()
}

function isIdentityQuestion(prompt: string): boolean {
  return /(who\s+(made|created|built|developed|owns)|your\s+(creator|owner|developer|maker)|what\s+model|කවුද\s*(හැදුවේ|නිර්මාණය|අයිති)|හැදුවෙ\s*කවුද|නිර්මාතෘ|අයිතිකරු)/i.test(
    prompt
  )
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
  ]
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim().length > 0) return c.trim()
  }
  return ''
}

type Turn = { role: 'user' | 'assistant'; content: string }

// Conversation memory. The main endpoint is a GET url, so only a few short turns go there;
// the POST fallback below receives the full (trimmed) history.
function cleanHistory(h: unknown): Turn[] {
  if (!Array.isArray(h)) return []
  return h
    .filter((m: any) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string')
    .slice(-6)
    .map((m: any) => ({ role: m.role, content: String(m.text).slice(0, 600) }))
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 12000) {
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

async function runChat(model: string, prompt: string, history: Turn[] = []): Promise<string> {
  const short = history
    .slice(-4)
    .map((t) => `${t.role === 'user' ? 'User' : 'AI'}: ${t.content.slice(0, 150)}`)
    .join('\n')
  const wrapped = encodeURIComponent(
    `${STRICT_SYSTEM_PROMPT}\n\n${short ? `Previous conversation:\n${short}\n\n` : ''}User: ${prompt}`
  )
  const key = encodeURIComponent(API_KEY)

  const endpoints =
    model === 'chatgpt'
      ? [
          `${BASE}/chatgpt?prompt=${wrapped}&api_key=${key}`,
          `${BASE}/duckai/chat?prompt=${wrapped}&model=gpt-6-luna&api_key=${key}`,
        ]
      : [
          `${BASE}/duckai/chat?prompt=${wrapped}&model=gpt-6-luna&api_key=${key}`,
          `${BASE}/chatgpt?prompt=${wrapped}&api_key=${key}`,
        ]

  for (const ep of endpoints) {
    const json = await fetchJsonWithTimeout(ep, 12000)
    if (json && json.status !== false) {
      const reply = extractReply(json)
      if (reply) return reply
    }
  }

  // Backup fallback
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 14000)
    const res = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
      body: JSON.stringify({
        model: 'openai-fast',
        messages: [
          { role: 'system', content: STRICT_SYSTEM_PROMPT },
          ...history,
          { role: 'user', content: prompt },
        ],
      }),
      signal: controller.signal,
      cache: 'no-store',
    })
    clearTimeout(timer)
    if (res.ok) {
      const data = await res.json().catch(() => null)
      const reply = data?.choices?.[0]?.message?.content
      if (typeof reply === 'string' && reply.trim()) return reply.trim()
    }
  } catch {}

  return ''
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}))
    const action = body?.action || 'chat'

    if (action === 'chat') {
      const prompt = String(body?.prompt || '').trim().slice(0, 1500)
      const history = cleanHistory(body?.history)
      const model = String(body?.model || 'duckai').toLowerCase()

      if (!prompt) {
        return NextResponse.json({ error: 'Please type a message.' }, { status: 400 })
      }

      if (isIdentityQuestion(prompt)) {
        const isSi = /[\u0D80-\u0DFF]/.test(prompt)
        const reply = isSi
          ? 'මම **HESHAN OFC AI** — දිනිදු හේෂාන් (Dinidu Heshan) විසින් නිර්මාණය කළ නිල AI සහායකයායි!'
          : 'I am **HESHAN OFC AI**, exclusively created and owned by Dinidu Heshan (දිනිදු හේෂාන්) for HESHAN OFC.'
        return NextResponse.json({ ok: true, reply, model: 'heshan-ofc-ai' })
      }

      const rawReply = await runChat(model, prompt, history)
      const reply = rawReply
        ? enforceHeshanIdentity(rawReply)
        : 'සමාවෙන්න, දැන් පොඩි network ප්‍රමාදයක් තියෙනවා. කරුණාකර නැවත පණිවිඩය යවන්න!'

      return NextResponse.json({ ok: true, reply, model: 'heshan-ofc-ai' })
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

      const endpoint = `${BASE}/remini?url=${encodeURIComponent(
        imageUrl
      )}&scale=${scale}&mode=remini&api_key=${encodeURIComponent(API_KEY)}`

      const json = await fetchJsonWithTimeout(endpoint, 25000)

      // Note: API returns "enhanced_url"
      const outUrl =
        json?.enhanced_url ||
        json?.result ||
        json?.url ||
        json?.image ||
        json?.data?.enhanced_url ||
        json?.data?.url

      if (json?.status !== false && typeof outUrl === 'string' && outUrl.startsWith('http')) {
        return NextResponse.json({ ok: true, enhancedUrl: outUrl })
      }

      return NextResponse.json(
        { error: 'Photo enhancement failed. Please try another public image URL.' },
        { status: 502 }
      )
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch {
    return NextResponse.json(
      { ok: true, reply: 'Network error. Please try again in a moment.' },
      { status: 200 }
    )
  }
}
