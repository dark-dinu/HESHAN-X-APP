'use client'
import { useEffect, useRef, useState } from 'react'

type AiTab = 'chat' | 'remini'
type AiModel = 'duckai' | 'chatgpt'

type ChatItem = {
  id: string
  role: 'user' | 'assistant'
  text: string
  time: string
}

const MODELS: { id: AiModel; label: string; tag: string }[] = [
  { id: 'duckai', label: 'HESHAN ULTRA', tag: 'FAST' },
  { id: 'chatgpt', label: 'HESHAN PRO', tag: 'PRO' },
]

const QUICK_PROMPTS = [
  { icon: '🎬', title: 'Movies & Cartoons', prompt: 'HESHAN OFC එකේ Movies සහ Cartoons ගැන කියන්න' },
  { icon: '💎', title: 'Premium LKR 200', prompt: 'Normal සහ Premium plan අතර වෙනස මොකක්ද?' },
  { icon: '🎵', title: 'Music Hub MP3', prompt: 'Music Hub එකෙන් සින්දු download කරගන්නේ කොහොමද?' },
  { icon: '🔥', title: 'TikTok Caption', prompt: 'Viral TikTok caption එකක් ලියලා දෙන්න' },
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
      time: nowTime(),
      text: 'ආයුබෝවන්! මම **HESHAN OFC AI** — දිනිදු හේෂාන් (Dinidu Heshan) විසින් නිර්මාණය කළ AI සහායකයා.\n\n**Movies, Music Hub, 4K Wallpapers, Premium (LKR 200 Lifetime)** හෝ Coding ඕනෑම දෙයක් අහන්න!',
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)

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

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: prompt, time: nowTime() },
    ])
    if (customPrompt === undefined) setInput('')
    setSending(true)

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'chat', model, prompt }),
      })
      const json = await res.json().catch(() => null)
      const replyText =
        typeof json?.reply === 'string' && json.reply.trim()
          ? json.reply.trim()
          : 'සමාවෙන්න, දැන් network ප්‍රමාදයක්. නැවත උත්සාහ කරන්න!'

      setMessages((prev) => [
        ...prev,
        { id: `ai-${Date.now()}`, role: 'assistant', text: replyText, time: nowTime() },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          text: 'Connection එක පරීක්ෂා කර නැවත උත්සාහ කරන්න.',
          time: nowTime(),
        },
      ])
    } finally {
      setSending(false)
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
      if (!res.ok || !json?.ok || !json?.enhancedUrl) {
        setReminiErr(json?.error || 'Photo enhancement failed.')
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
    <div className="ai-fixed-root">
      <style>{css}</style>

      <header className="ai-top">
        <div className="ai-top-row">
          <div className="ai-brand">
            <div className="ai-orb">H</div>
            <div>
              <div className="ai-name">
                HESHAN OFC <span>AI</span>
              </div>
              <div className="ai-status">
                <i /> Online
              </div>
            </div>
          </div>

          <div className="ai-seg">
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

        {tab === 'chat' && (
          <div className="ai-model-row">
            <div className="ai-models">
              {MODELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={model === m.id ? 'active' : ''}
                  onClick={() => setModel(m.id)}
                >
                  {m.label} <span>{m.tag}</span>
                </button>
              ))}
            </div>
            {messages.length > 1 && (
              <button
                type="button"
                className="ai-clear"
                onClick={() => setMessages([messages[0]])}
              >
                + New
              </button>
            )}
          </div>
        )}
      </header>

      {tab === 'chat' ? (
        <div className="ai-body">
          <div className="ai-scroll">
            <div className="ai-list">
              {messages.map((m) => (
                <div key={m.id} className={`ai-row ${m.role}`}>
                  {m.role === 'assistant' && <div className="ai-av">AI</div>}
                  <div className={`ai-bub ${m.role}`}>
                    {m.role === 'assistant' && (
                      <div className="ai-meta">
                        <span>HESHAN OFC AI</span>
                        <div>
                          <em>{m.time}</em>
                          <button type="button" onClick={() => copyText(m.id, m.text)}>
                            {copiedId === m.id ? 'Copied ✓' : 'Copy'}
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="ai-txt">{renderFormattedText(m.text)}</div>
                    {m.role === 'user' && <div className="ai-utime">{m.time}</div>}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="ai-row assistant">
                  <div className="ai-av">AI</div>
                  <div className="ai-bub assistant ai-dots">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              )}

              {messages.length === 1 && !sending && (
                <div className="ai-qgrid">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q.title}
                      type="button"
                      className="ai-qcard"
                      onClick={() => sendMessage(undefined, q.prompt)}
                    >
                      <span>{q.icon}</span>
                      <strong>{q.title}</strong>
                    </button>
                  ))}
                </div>
              )}

              <div ref={endRef} />
            </div>
          </div>

          <div className="ai-bar-wrap">
            <form onSubmit={(e) => sendMessage(e)} className="ai-bar">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask HESHAN OFC AI anything..."
              />
              <button type="submit" disabled={sending || !input.trim()}>
                {sending ? '…' : 'Send'}
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="ai-remini-scroll">
          <div className="ai-remini-box">
            <div className="ai-rbadge">HD UPSCALE</div>
            <h2>Remini Photo Enhancer</h2>
            <p>Paste any image URL to sharpen and upscale to crisp HD quality.</p>

            <form onSubmit={handleEnhance} className="ai-rform">
              <input
                type="url"
                value={imgUrl}
                onChange={(e) => setImgUrl(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                required
              />
              <div className="ai-scales">
                <button
                  type="button"
                  className={scale === 2 ? 'active' : ''}
                  onClick={() => setScale(2)}
                >
                  2x HD
                </button>
                <button
                  type="button"
                  className={scale === 4 ? 'active' : ''}
                  onClick={() => setScale(4)}
                >
                  4x Ultra HD
                </button>
              </div>
              <button type="submit" disabled={enhancing || !imgUrl.trim()} className="ai-go">
                {enhancing ? 'Enhancing...' : 'Enhance Photo ✨'}
              </button>
            </form>

            {reminiErr && <div className="ai-err">{reminiErr}</div>}

            {enhancedUrl && (
              <div className="ai-out">
                <img src={enhancedUrl} alt="Enhanced HD" />
                <a href={enhancedUrl} target="_blank" rel="noopener noreferrer" download>
                  Download Enhanced HD ↓
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

const css = `
.ai-fixed-root{
  position:fixed;
  inset:0;
  width:100%;
  max-width:100vw;
  height:100%;
  display:flex;
  flex-direction:column;
  overflow:hidden;
  background:radial-gradient(circle at 50% 0%, rgba(239,68,68,.16), transparent 45%), #05070d;
  color:#f8fafc;
  font-family:Inter,system-ui,-apple-system,sans-serif;
  z-index:20;
  box-sizing:border-box;
}
.ai-fixed-root *{box-sizing:border-box}

.ai-top{
  flex-shrink:0;
  padding:10px 14px 8px;
  background:rgba(7,10,18,.94);
  border-bottom:1px solid rgba(255,255,255,.08);
  backdrop-filter:blur(14px);
}
.ai-top-row{
  max-width:860px;margin:0 auto;
  display:flex;align-items:center;justify-content:space-between;gap:10px;
}
.ai-brand{display:flex;align-items:center;gap:9px;min-width:0}
.ai-orb{
  flex-shrink:0;width:34px;height:34px;border-radius:11px;
  display:grid;place-items:center;
  background:linear-gradient(135deg,#ef4444,#991b1b);
  font-weight:900;font-size:16px;color:#fff;
  box-shadow:0 0 14px rgba(239,68,68,.4);
}
.ai-name{font-size:14.5px;font-weight:900;white-space:nowrap}
.ai-name span{color:#ef4444}
.ai-status{display:flex;align-items:center;gap:5px;font-size:10.5px;color:#94a3b8;font-weight:600}
.ai-status i{width:6px;height:6px;border-radius:50%;background:#22c55e;display:inline-block}

.ai-seg{
  display:flex;gap:3px;padding:3px;border-radius:11px;
  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);
  flex-shrink:0;
}
.ai-seg button{
  border:0;background:transparent;color:#94a3b8;
  padding:6px 10px;border-radius:8px;font:700 11.5px inherit;cursor:pointer;
}
.ai-seg button.active{background:#ef4444;color:#fff}

.ai-model-row{
  max-width:860px;margin:8px auto 0;
  display:flex;align-items:center;justify-content:space-between;gap:8px;
}
.ai-models{display:flex;gap:6px;min-width:0}
.ai-models button{
  display:inline-flex;align-items:center;gap:5px;
  padding:5px 10px;border-radius:999px;
  border:1px solid rgba(255,255,255,.1);
  background:rgba(15,23,42,.8);color:#cbd5e1;
  font:700 10.5px inherit;cursor:pointer;white-space:nowrap;
}
.ai-models button span{font-size:9px;color:#f87171}
.ai-models button.active{border-color:#ef4444;background:rgba(239,68,68,.18);color:#fff}
.ai-clear{
  padding:5px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.12);
  background:rgba(255,255,255,.06);color:#e2e8f0;font:700 10.5px inherit;cursor:pointer;
}

.ai-body{
  flex:1;min-height:0;width:100%;
  display:flex;flex-direction:column;overflow:hidden;
}
.ai-scroll{
  flex:1;min-height:0;width:100%;
  overflow-y:auto;overflow-x:hidden;
  padding:14px 12px;
  -webkit-overflow-scrolling:touch;
}
.ai-list{
  max-width:860px;margin:0 auto;
  display:flex;flex-direction:column;gap:12px;
}

.ai-row{display:flex;gap:8px;align-items:flex-end;width:100%;min-width:0}
.ai-row.user{justify-content:flex-end}
.ai-av{
  flex-shrink:0;width:26px;height:26px;border-radius:9px;
  display:grid;place-items:center;
  background:linear-gradient(135deg,#ef4444,#7f1d1d);
  font-size:9.5px;font-weight:900;color:#fff;
}
.ai-bub{
  max-width:84%;min-width:0;
  padding:10px 13px;border-radius:16px;
  font-size:13.5px;line-height:1.52;
  overflow-wrap:anywhere;word-break:break-word;
}
.ai-bub.user{
  background:linear-gradient(135deg,#ef4444,#b91c1c);
  color:#fff;border-bottom-right-radius:4px;
}
.ai-bub.assistant{
  background:rgba(15,23,42,.92);
  border:1px solid rgba(255,255,255,.09);
  color:#f1f5f9;border-bottom-left-radius:4px;
}
.ai-meta{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  margin-bottom:5px;font-size:10px;
}
.ai-meta span{color:#f87171;font-weight:800}
.ai-meta div{display:flex;align-items:center;gap:7px}
.ai-meta em{font-style:normal;color:#94a3b8}
.ai-meta button{
  border:0;background:rgba(255,255,255,.09);color:#e2e8f0;
  padding:2px 6px;border-radius:5px;font:700 9.5px inherit;cursor:pointer;
}
.ai-txt{white-space:pre-wrap}
.ai-utime{font-size:9.5px;color:rgba(255,255,255,.78);text-align:right;margin-top:4px}
.ai-inline-code{
  background:rgba(239,68,68,.16);color:#fca5a5;
  padding:1px 5px;border-radius:4px;font-family:monospace;font-size:12px;
}
.ai-codeblock{
  margin:8px 0;padding:10px;border-radius:10px;
  background:#02040a;border:1px solid rgba(255,255,255,.1);
  overflow-x:auto;max-width:100%;font-family:monospace;font-size:12px;color:#e2e8f0;
}

.ai-dots{display:flex;gap:5px;padding:12px 14px}
.ai-dots span{
  width:7px;height:7px;border-radius:50%;background:#ef4444;
  animation:aiB 1s infinite;
}
.ai-dots span:nth-child(2){animation-delay:.15s}
.ai-dots span:nth-child(3){animation-delay:.3s}
@keyframes aiB{0%,80%,100%{transform:translateY(0);opacity:.35}40%{transform:translateY(-4px);opacity:1}}

.ai-qgrid{
  display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px;
}
.ai-qcard{
  display:flex;align-items:center;gap:8px;text-align:left;
  padding:11px 12px;border-radius:13px;
  border:1px solid rgba(255,255,255,.09);
  background:rgba(15,23,42,.75);color:#f8fafc;
  font:700 12px inherit;cursor:pointer;
}
.ai-qcard:active{transform:scale(.98)}

.ai-bar-wrap{
  flex-shrink:0;width:100%;
  padding:8px 12px calc(10px + env(safe-area-inset-bottom));
  background:rgba(5,7,13,.96);
  border-top:1px solid rgba(255,255,255,.08);
}
.ai-bar{
  max-width:860px;margin:0 auto;
  display:flex;gap:8px;align-items:center;
}
.ai-bar input{
  flex:1;min-width:0;height:44px;padding:0 14px;border-radius:13px;
  border:1px solid rgba(255,255,255,.12);
  background:rgba(15,23,42,.95);color:#fff;font-size:14px;outline:none;
}
.ai-bar button{
  flex-shrink:0;height:44px;padding:0 18px;border:0;border-radius:13px;
  background:linear-gradient(135deg,#ef4444,#b91c1c);
  color:#fff;font:800 13.5px inherit;cursor:pointer;
}
.ai-bar button:disabled{opacity:.45;cursor:not-allowed}

.ai-remini-scroll{
  flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;
  padding:20px 14px 36px;display:flex;justify-content:center;align-items:flex-start;
}
.ai-remini-box{
  width:100%;max-width:520px;padding:20px;border-radius:20px;
  background:rgba(15,23,42,.92);border:1px solid rgba(255,255,255,.1);
}
.ai-rbadge{
  display:inline-block;padding:3px 9px;border-radius:999px;
  background:rgba(239,68,68,.16);border:1px solid rgba(239,68,68,.35);
  font-size:10px;font-weight:800;color:#fca5a5;margin-bottom:8px;
}
.ai-remini-box h2{margin:0 0 6px;font-size:19px;font-weight:900}
.ai-remini-box p{margin:0 0 14px;font-size:13px;color:#94a3b8}
.ai-rform{display:flex;flex-direction:column;gap:10px}
.ai-rform input{
  width:100%;height:44px;padding:0 13px;border-radius:12px;
  border:1px solid rgba(255,255,255,.12);
  background:#04060b;color:#fff;font-size:13.5px;outline:none;
}
.ai-scales{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ai-scales button{
  height:38px;border-radius:11px;border:1px solid rgba(255,255,255,.1);
  background:rgba(255,255,255,.05);color:#cbd5e1;font:700 12.5px inherit;cursor:pointer;
}
.ai-scales button.active{border-color:#ef4444;background:rgba(239,68,68,.18);color:#fff}
.ai-go{
  height:44px;border:0;border-radius:13px;
  background:linear-gradient(135deg,#ef4444,#b91c1c);
  color:#fff;font:800 14px inherit;cursor:pointer;
}
.ai-go:disabled{opacity:.5}
.ai-err{
  margin-top:12px;padding:10px 12px;border-radius:10px;font-size:12px;
  background:rgba(239,68,68,.15);border:1px solid rgba(239,68,68,.35);color:#fecaca;
}
.ai-out{margin-top:14px;display:flex;flex-direction:column;gap:10px}
.ai-out img{width:100%;border-radius:13px;border:1px solid rgba(255,255,255,.12)}
.ai-out a{
  display:grid;place-items:center;height:44px;border-radius:12px;
  text-decoration:none;background:linear-gradient(135deg,#10b981,#059669);
  color:#fff;font:800 13.5px inherit;
}
`
