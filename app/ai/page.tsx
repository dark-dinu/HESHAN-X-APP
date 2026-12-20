'use client'
import { useEffect, useRef, useState } from 'react'

type AiTab = 'chat' | 'remini'
type AiModel = 'duckai' | 'chatgpt' | 'deepseek'

type ChatItem = {
  id: string
  role: 'user' | 'assistant'
  text: string
  model?: AiModel
  time: string
}

const MODELS: { id: AiModel; label: string; tag: string }[] = [
  { id: 'duckai', label: 'HESHAN ULTRA', tag: 'FAST' },
  { id: 'chatgpt', label: 'HESHAN PRO', tag: 'V2' },
  { id: 'deepseek', label: 'HESHAN LOGIC', tag: 'CODE' },
]

const QUICK_PROMPTS = [
  { icon: '🎬', title: 'Movies & Cartoons', prompt: 'HESHAN OFC එකේ Movies සහ Cartoons ගැන කියන්න' },
  { icon: '💎', title: 'Premium LKR 200', prompt: 'Normal සහ Premium plan අතර වෙනස මොකක්ද?' },
  { icon: '🎵', title: 'Music Hub MP3', prompt: 'Music Hub එකෙන් සින්දු download කරගන්නේ කොහොමද?' },
  { icon: '🔥', title: 'TikTok Caption', prompt: 'Viral TikTok caption එකක් ලියලා දෙන්න' },
  { icon: '💻', title: 'Python Bot', prompt: 'Write a simple Python Telegram bot script' },
  { icon: '👑', title: 'About Creator', prompt: 'ඔයාව හැදුවේ කවුද?' },
]

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function renderFormattedText(text: string) {
  const blocks = text.split(/(```[\s\S]*?```)/g)
  return blocks.map((block, bi) => {
    if (block.startsWith('```') && block.endsWith('```')) {
      const cleaned = block.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '')
      return (
        <pre key={bi} className="ai-codeblock">
          <code>{cleaned}</code>
        </pre>
      )
    }

    const parts = block.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    return (
      <span key={bi}>
        {parts.map((part, pi) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={pi}>{part.slice(2, -2)}</strong>
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code key={pi} className="ai-inline-code">
                {part.slice(1, -1)}
              </code>
            )
          }
          return <span key={pi}>{part}</span>
        })}
      </span>
    )
  })
}

export default function AiStudioPage() {
  const [tab, setTab] = useState<AiTab>('chat')
  const [model, setModel] = useState<AiModel>('duckai')
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      model: 'duckai',
      time: nowTime(),
      text: 'ආයුබෝවන්! මම **HESHAN OFC AI** — දිනිදු හේෂාන් (Dinidu Heshan) විසින් නිර්මාණය කළ නිල AI සහායකයා.\n\n**Movies, Music Hub, 4K Wallpapers, Premium Plan (LKR 200 Lifetime)** හෝ Coding/Caption ඕනෑම දෙයක් සිංහලෙන් හෝ English වලින් අහන්න!',
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [imgUrl, setImgUrl] = useState('')
  const [scale, setScale] = useState<2 | 4>(2)
  const [enhancing, setEnhancing] = useState(false)
  const [enhancedUrl, setEnhancedUrl] = useState('')
  const [reminiErr, setReminiErr] = useState('')

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const sendMessage = async (e?: React.FormEvent, customPrompt?: string) => {
    if (e) e.preventDefault()
    const prompt = (customPrompt !== undefined ? customPrompt : input).trim()
    if (!prompt || sending) return

    const userMsg: ChatItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: prompt,
      time: nowTime(),
    }
    setMessages((prev) => [...prev, userMsg])
    if (customPrompt === undefined) setInput('')
    setSending(true)

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'chat', model, prompt }),
      })
      const json = await res.json().catch(() => null)
      let replyText = typeof json?.reply === 'string' ? json.reply.trim() : ''

      // Client-side backup fallback if API route fails or returns empty
      if (!replyText) {
        const sys =
          'You are HESHAN OFC AI created solely by Dinidu Heshan (දිනිදු හේෂාන්) for [https://app.heshanofc.site](https://app.heshanofc.site). Site features: Movies & Sinhala dubbed/subbed cartoons, Music Hub with MP3 downloads, 4K Wallpapers, Normal (Free) & Premium (LKR 200 Lifetime). Never mention OpenAI, GPT, Google, Gemini, DuckAI, or Chamindu. Reply in the same language.'
        const postRes = await fetch('[https://text.pollinations.ai/openai](https://text.pollinations.ai/openai)', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'openai-fast',
            messages: [
              { role: 'system', content: sys },
              { role: 'user', content: prompt },
            ],
          }),
        })
        if (postRes.ok) {
          const data = await postRes.json().catch(() => null)
          replyText = data?.choices?.[0]?.message?.content?.trim() || ''
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          model,
          time: nowTime(),
          text:
            replyText ||
            'සමාවෙන්න, දැන් පොඩි network ප්‍රමාදයක් තියෙනවා. කරුණාකර තත්පර කිහිපයකින් නැවත message එක යවන්න!',
        },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          model,
          time: nowTime(),
          text: 'Connection එක පරීක්ෂා කර නැවත උත්සාහ කරන්න.',
        },
      ])
    } finally {
      setSending(false)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }

  const copyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 1500)
  }

  const handleEnhance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!imgUrl.trim() || enhancing) return
    setEnhancing(true)
    setReminiErr('')
    setEnhancedUrl('')

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'remini', url: imgUrl.trim(), scale }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.ok) {
        setReminiErr(json?.error || 'Photo enhancement failed. Try another URL.')
      } else {
        setEnhancedUrl(json.enhancedUrl)
      }
    } catch {
      setReminiErr('Network error while enhancing photo.')
    } finally {
      setEnhancing(false)
    }
  }

  return (
    <main className="ai-shell">
      <style>{css}</style>

      {/* Ambient Glow */}
      <div className="ai-glow ai-glow-1" />
      <div className="ai-glow ai-glow-2" />

      {/* Top Glass Header */}
      <header className="ai-header">
        <div className="ai-header-inner">
          <div className="ai-brand">
            <div className="ai-logo-orb">
              <span>H</span>
            </div>
            <div>
              <div className="ai-brand-title">
                HESHAN OFC <span className="ai-red">AI</span>
              </div>
              <div className="ai-brand-sub">
                <span className="ai-live-dot" /> Online • Powered by HESHAN OFC
              </div>
            </div>
          </div>

          <div className="ai-header-actions">
            <div className="ai-tab-pill">
              <button
                type="button"
                className={tab === 'chat' ? 'active' : ''}
                onClick={() => setTab('chat')}
              >
                Chat
              </button>
              <button
                type="button"
                className={tab === 'remini' ? 'active' : ''}
                onClick={() => setTab('remini')}
              >
                HD Enhance
              </button>
            </div>
          </div>
        </div>

        {tab === 'chat' && (
          <div className="ai-model-bar">
            <div className="ai-model-scroll">
              {MODELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`ai-mchip ${model === m.id ? 'active' : ''}`}
                  onClick={() => setModel(m.id)}
                >
                  <span>{m.label}</span>
                  <em>{m.tag}</em>
                </button>
              ))}
            </div>
            {messages.length > 1 && (
              <button
                type="button"
                className="ai-newchat-btn"
                onClick={() => setMessages([messages[0]])}
              >
                + New
              </button>
            )}
          </div>
        )}
      </header>

      {/* Main Content Area */}
      {tab === 'chat' ? (
        <section className="ai-chat-area">
          <div className="ai-messages-scroll">
            <div className="ai-messages-inner">
              {messages.map((m) => (
                <div key={m.id} className={`ai-row ${m.role}`}>
                  {m.role === 'assistant' && (
                    <div className="ai-avatar">AI</div>
                  )}
                  <div className={`ai-bubble ${m.role}`}>
                    {m.role === 'assistant' && (
                      <div className="ai-bubble-meta">
                        <span className="ai-sender">HESHAN OFC AI</span>
                        <div className="ai-meta-right">
                          <span className="ai-time">{m.time}</span>
                          <button
                            type="button"
                            className="ai-copy-btn"
                            onClick={() => copyText(m.id, m.text)}
                          >
                            {copiedId === m.id ? 'Copied ✓' : 'Copy'}
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="ai-content">{renderFormattedText(m.text)}</div>
                    {m.role === 'user' && (
                      <div className="ai-user-time">{m.time}</div>
                    )}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="ai-row assistant">
                  <div className="ai-avatar">AI</div>
                  <div className="ai-bubble assistant ai-thinking">
                    <span className="ai-dot-bounce" />
                    <span className="ai-dot-bounce" />
                    <span className="ai-dot-bounce" />
                  </div>
                </div>
              )}

              {messages.length === 1 && !sending && (
                <div className="ai-quick-grid">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q.title}
                      type="button"
                      className="ai-quick-card"
                      onClick={() => sendMessage(undefined, q.prompt)}
                    >
                      <span className="ai-q-icon">{q.icon}</span>
                      <div className="ai-q-text">
                        <strong>{q.title}</strong>
                        <span>{q.prompt}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <div ref={endRef} />
            </div>
          </div>

          {/* Sticky Bottom Composer */}
          <div className="ai-composer-wrap">
            <form onSubmit={(e) => sendMessage(e)} className="ai-composer">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask HESHAN OFC AI anything..."
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="ai-send-btn"
                aria-label="Send message"
              >
                {sending ? (
                  <span className="ai-spinner" />
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m22 2-7 20-4-9-9-4Z" />
                    <path d="M22 2 11 13" />
                  </svg>
                )}
              </button>
            </form>
            <div className="ai-footnote">
              HESHAN OFC AI • Made by Dinidu Heshan
            </div>
          </div>
        </section>
      ) : (
        <section className="ai-remini-area">
          <div className="ai-remini-card">
            <div className="ai-remini-badge">4K AI UPSCALE</div>
            <h2>HD Photo Enhancer</h2>
            <p>
              Paste any public image URL to sharpen faces, reduce blur, and upscale into crisp HD quality.
            </p>

            <form onSubmit={handleEnhance} className="ai-remini-form">
              <input
                type="url"
                value={imgUrl}
                onChange={(e) => setImgUrl(e.target.value)}
                placeholder="[https://example.com/photo.jpg](https://example.com/photo.jpg)"
                required
              />

              <div className="ai-scale-grid">
                <button
                  type="button"
                  className={scale === 2 ? 'active' : ''}
                  onClick={() => setScale(2)}
                >
                  2x HD Upscale
                </button>
                <button
                  type="button"
                  className={scale === 4 ? 'active' : ''}
                  onClick={() => setScale(4)}
                >
                  4x Ultra HD
                </button>
              </div>

              <button type="submit" disabled={enhancing || !imgUrl.trim()} className="ai-enh-btn">
                {enhancing ? 'Enhancing Photo...' : 'Enhance Photo ✨'}
              </button>
            </form>

            {reminiErr && <div className="ai-err">{reminiErr}</div>}

            {enhancedUrl && (
              <div className="ai-result-box">
                <img src={enhancedUrl} alt="Enhanced HD" />
                <a
                  href={enhancedUrl}
                  download="heshan-ofc-hd.jpg"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ai-dl-btn"
                >
                  Download Enhanced HD ↓
                </a>
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  )
}

const css = `
*{box-sizing:border-box}
.ai-shell{
  position:relative;
  display:flex;
  flex-direction:column;
  height:100dvh;
  width:100%;
  overflow:hidden;
  color:#f8fafc;
  background:#04060b;
  font-family:Inter,system-ui,-apple-system,sans-serif;
}

.ai-glow{
  position:fixed;
  border-radius:50%;
  filter:blur(90px);
  pointer-events:none;
  z-index:0;
}
.ai-glow-1{
  top:-120px;left:50%;transform:translateX(-50%);
  width:460px;height:300px;
  background:rgba(239,68,68,.20);
}
.ai-glow-2{
  bottom:-140px;right:-80px;
  width:380px;height:320px;
  background:rgba(56,189,248,.12);
}

/* Header */
.ai-header{
  position:relative;z-index:10;
  background:rgba(7,10,19,.86);
  backdrop-filter:blur(18px);
  border-bottom:1px solid rgba(255,255,255,.08);
  padding:10px 14px 8px;
}
.ai-header-inner{
  max-width:960px;margin:0 auto;
  display:flex;align-items:center;justify-content:space-between;gap:10px;
}
.ai-brand{display:flex;align-items:center;gap:10px}
.ai-logo-orb{
  width:36px;height:36px;border-radius:12px;
  display:grid;place-items:center;
  background:linear-gradient(135deg,#ef4444,#991b1b);
  box-shadow:0 0 18px rgba(239,68,68,.45);
  font-weight:900;font-size:17px;color:#fff;
}
.ai-brand-title{font-size:15px;font-weight:900;letter-spacing:-.01em}
.ai-red{color:#ef4444}
.ai-brand-sub{
  display:flex;align-items:center;gap:5px;
  font-size:10.5px;color:#94a3b8;font-weight:600;
}
.ai-live-dot{
  width:6px;height:6px;border-radius:50%;
  background:#22c55e;box-shadow:0 0 8px #22c55e;
}

.ai-tab-pill{
  display:flex;gap:3px;padding:3px;border-radius:12px;
  background:rgba(255,255,255,.05);
  border:1px solid rgba(255,255,255,.08);
}
.ai-tab-pill button{
  border:0;background:transparent;color:#94a3b8;
  padding:6px 11px;border-radius:9px;
  font:700 11.5px inherit;cursor:pointer;transition:.2s;
}
.ai-tab-pill button.active{
  background:linear-gradient(135deg,#ef4444,#b91c1c);
  color:#fff;box-shadow:0 4px 12px rgba(239,68,68,.35);
}

.ai-model-bar{
  max-width:960px;margin:8px auto 0;
  display:flex;align-items:center;justify-content:space-between;gap:8px;
}
.ai-model-scroll{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
.ai-model-scroll::-webkit-scrollbar{display:none}
.ai-mchip{
  display:inline-flex;align-items:center;gap:6px;
  padding:5px 10px;border-radius:999px;
  border:1px solid rgba(255,255,255,.09);
  background:rgba(15,23,42,.75);color:#cbd5e1;
  font:700 10.5px inherit;white-space:nowrap;cursor:pointer;transition:.2s;
}
.ai-mchip em{
  font-style:normal;font-size:9px;padding:1px 5px;border-radius:4px;
  background:rgba(255,255,255,.09);color:#f87171;
}
.ai-mchip.active{
  border-color:rgba(239,68,68,.65);
  background:rgba(239,68,68,.16);color:#fff;
}
.ai-newchat-btn{
  flex-shrink:0;padding:5px 10px;border-radius:999px;
  border:1px solid rgba(255,255,255,.12);
  background:rgba(255,255,255,.05);color:#e2e8f0;
  font:700 10.5px inherit;cursor:pointer;
}

/* Chat Area */
.ai-chat-area{
  position:relative;z-index:5;
  flex:1;display:flex;flex-direction:column;min-height:0;
}
.ai-messages-scroll{
  flex:1;overflow-y:auto;padding:16px 12px 10px;
}
.ai-messages-inner{
  max-width:960px;margin:0 auto;
  display:flex;flex-direction:column;gap:14px;
}

.ai-row{display:flex;gap:9px;align-items:flex-end}
.ai-row.user{justify-content:flex-end}
.ai-avatar{
  flex-shrink:0;width:28px;height:28px;border-radius:10px;
  display:grid;place-items:center;
  background:linear-gradient(135deg,#ef4444,#7f1d1d);
  font-size:10px;font-weight:900;color:#fff;
  box-shadow:0 0 12px rgba(239,68,68,.35);
}

.ai-bubble{
  max-width:85%;padding:12px 14px;border-radius:18px;
  font-size:13.5px;line-height:1.58;word-break:break-word;
}
.ai-bubble.user{
  background:linear-gradient(135deg,#ef4444,#b91c1c);
  color:#fff;border-bottom-right-radius:4px;
  box-shadow:0 6px 20px rgba(239,68,68,.25);
}
.ai-bubble.assistant{
  background:rgba(15,23,42,.88);
  border:1px solid rgba(255,255,255,.09);
  color:#f1f5f9;border-bottom-left-radius:4px;
  backdrop-filter:blur(10px);
}
.ai-bubble-meta{
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  margin-bottom:6px;
}
.ai-sender{font-size:10px;font-weight:800;letter-spacing:.05em;color:#f87171}
.ai-meta-right{display:flex;align-items:center;gap:8px}
.ai-time,.ai-user-time{font-size:9.5px;color:#94a3b8;opacity:.85}
.ai-user-time{text-align:right;margin-top:4px;color:rgba(255,255,255,.78)}
.ai-copy-btn{
  border:0;background:rgba(255,255,255,.08);color:#cbd5e1;
  padding:2px 7px;border-radius:6px;font:700 10px inherit;cursor:pointer;
}
.ai-content{white-space:pre-wrap}
.ai-inline-code{
  background:rgba(239,68,68,.15);color:#fca5a5;
  padding:1px 6px;border-radius:5px;font-family:monospace;font-size:12.5px;
}
.ai-codeblock{
  margin:8px 0;padding:10px 12px;border-radius:12px;
  background:#02040a;border:1px solid rgba(255,255,255,.1);
  overflow-x:auto;font-family:monospace;font-size:12px;line-height:1.5;color:#e2e8f0;
}

.ai-thinking{display:flex;gap:5px;padding:12px 16px}
.ai-dot-bounce{
  width:7px;height:7px;border-radius:50%;background:#ef4444;
  animation:aiBounce 1s infinite;
}
.ai-dot-bounce:nth-child(2){animation-delay:.16s}
.ai-dot-bounce:nth-child(3){animation-delay:.32s}
@keyframes aiBounce{0%,80%,100%{transform:translateY(0);opacity:.35}40%{transform:translateY(-5px);opacity:1}}

/* Quick Prompt Cards */
.ai-quick-grid{
  display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));
  gap:9px;margin-top:6px;
}
.ai-quick-card{
  display:flex;align-items:flex-start;gap:10px;text-align:left;
  padding:12px;border-radius:15px;
  border:1px solid rgba(255,255,255,.08);
  background:rgba(15,23,42,.65);color:#f8fafc;cursor:pointer;
  transition:border-color .2s,transform .15s,background .2s;
}
.ai-quick-card:hover{
  border-color:rgba(239,68,68,.55);
  background:rgba(239,68,68,.09);
  transform:translateY(-1px);
}
.ai-q-icon{font-size:19px;line-height:1}
.ai-q-text{display:flex;flex-direction:column;gap:2px}
.ai-q-text strong{font-size:12.5px;font-weight:800}
.ai-q-text span{font-size:11px;color:#94a3b8}

/* Composer */
.ai-composer-wrap{
  padding:10px 12px calc(12px + env(safe-area-inset-bottom));
  background:linear-gradient(to top,#04060b 65%,rgba(4,6,11,0));
}
.ai-composer{
  max-width:960px;margin:0 auto;
  display:flex;align-items:center;gap:8px;
  padding:6px 6px 6px 14px;border-radius:18px;
  background:rgba(15,23,42,.95);
  border:1px solid rgba(255,255,255,.12);
  box-shadow:0 10px 30px rgba(0,0,0,.45);
}
.ai-composer input{
  flex:1;min-width:0;height:40px;border:0;background:transparent;
  color:#fff;font-size:14px;outline:none;
}
.ai-send-btn{
  width:42px;height:42px;border:0;border-radius:13px;
  display:grid;place-items:center;cursor:pointer;
  background:linear-gradient(135deg,#ef4444,#b91c1c);
  color:#fff;box-shadow:0 6px 18px rgba(239,68,68,.4);
  transition:transform .15s,opacity .2s;
}
.ai-send-btn:disabled{opacity:.45;cursor:not-allowed}
.ai-send-btn:not(:disabled):active{transform:scale(.94)}
.ai-spinner{
  width:16px;height:16px;border-radius:50%;
  border:2px solid rgba(255,255,255,.35);border-top-color:#fff;
  animation:spin .7s linear infinite;
}
@keyframes spin{to{transform:rotate(360deg)}}
.ai-footnote{
  text-align:center;margin-top:6px;
  font-size:10px;color:#64748b;font-weight:600;
}

/* HD Enhancer */
.ai-remini-area{
  position:relative;z-index:5;flex:1;overflow-y:auto;
  padding:22px 14px 36px;display:flex;align-items:flex-start;justify-content:center;
}
.ai-remini-card{
  width:100%;max-width:560px;padding:22px;border-radius:22px;
  background:rgba(15,23,42,.88);border:1px solid rgba(255,255,255,.1);
  backdrop-filter:blur(16px);
}
.ai-remini-badge{
  display:inline-block;padding:3px 9px;border-radius:999px;
  background:rgba(239,68,68,.16);border:1px solid rgba(239,68,68,.35);
  font-size:10px;font-weight:800;color:#fca5a5;margin-bottom:8px;
}
.ai-remini-card h2{margin:0 0 6px;font-size:20px;font-weight:900}
.ai-remini-card p{margin:0 0 16px;font-size:13px;color:#94a3b8;line-height:1.5}
.ai-remini-form{display:flex;flex-direction:column;gap:11px}
.ai-remini-form input{
  height:46px;padding:0 14px;border-radius:13px;
  border:1px solid rgba(255,255,255,.12);
  background:rgba(4,6,11,.9);color:#fff;font-size:13.5px;outline:none;
}
.ai-scale-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ai-scale-grid button{
  height:40px;border-radius:12px;
  border:1px solid rgba(255,255,255,.1);
  background:rgba(255,255,255,.04);color:#cbd5e1;
  font:700 12.5px inherit;cursor:pointer;
}
.ai-scale-grid button.active{
  border-color:rgba(239,68,68,.65);background:rgba(239,68,68,.16);color:#fff;
}
.ai-enh-btn{
  height:46px;border:0;border-radius:14px;
  background:linear-gradient(135deg,#ef4444,#b91c1c);
  color:#fff;font:800 14px inherit;cursor:pointer;
  box-shadow:0 8px 24px rgba(239,68,68,.35);
}
.ai-enh-btn:disabled{opacity:.5;cursor:not-allowed}
.ai-err{
  margin-top:12px;padding:10px 12px;border-radius:11px;font-size:12px;
  background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.35);color:#fecaca;
}
.ai-result-box{margin-top:16px;display:flex;flex-direction:column;gap:11px}
.ai-result-box img{width:100%;border-radius:14px;border:1px solid rgba(255,255,255,.12)}
.ai-dl-btn{
  display:grid;place-items:center;height:46px;border-radius:13px;
  text-decoration:none;background:linear-gradient(135deg,#10b981,#059669);
  color:#fff;font:800 13.5px inherit;
}

@media (max-width:640px){
  .ai-bubble{max-width:90%;font-size:13px}
  .ai-quick-grid{grid-template-columns:1fr 1fr}
  .ai-quick-card{padding:10px}
  .ai-q-text span{display:none}
}
`
