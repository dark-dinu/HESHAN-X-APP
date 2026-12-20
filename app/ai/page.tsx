'use client'
import Link from 'next/link'
import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

/* ------------------------------------------------------------------ */
/*  Types & constants                                                  */
/* ------------------------------------------------------------------ */
type Tab = 'chat' | 'remini'
type Model = 'duckai' | 'chatgpt'
type Msg = { id: string; role: 'user' | 'assistant'; text: string; ts: number }

const MODELS: { id: Model; label: string; tag: string }[] = [
  { id: 'duckai', label: 'HESHAN ULTRA', tag: 'FAST' },
  { id: 'chatgpt', label: 'HESHAN PRO', tag: 'PRO' },
]
const QUICK = [
  { icon: '🎬', title: 'Movies & Cartoons', sub: 'Sinhala dubbed & subbed', prompt: 'HESHAN OFC එකේ Movies සහ Cartoons ගැන කියන්න' },
  { icon: '💎', title: 'Premium LKR 200', sub: 'Plans වෙනස', prompt: 'Normal සහ Premium plan අතර වෙනස මොකක්ද?' },
  { icon: '🎵', title: 'Music Hub MP3', sub: 'Download කරන හැටි', prompt: 'Music Hub එකෙන් සින්දු download කරගන්නේ කොහොමද?' },
  { icon: '🔥', title: 'TikTok Caption', sub: 'Viral captions', prompt: 'Viral TikTok caption එකක් ලියලා දෙන්න' },
]
const KEY = 'heshan_ai_chat_v2'
const uid = () => Math.random().toString(36).slice(2, 10)
const hm = (ts: number) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

/* ------------------------------------------------------------------ */
/*  Tiny markdown renderer (headings, lists, bold, italic, code, links) */
/* ------------------------------------------------------------------ */
function inline(s: string, k: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*[^*\s][^*]*\*)/g).filter(Boolean).map((p, i) => {
    if (p.length > 4 && p.startsWith('**') && p.endsWith('**')) return <strong key={k + i}>{p.slice(2, -2)}</strong>
    if (p.length > 2 && p.startsWith('`') && p.endsWith('`')) return <code key={k + i} className="ic">{p.slice(1, -1)}</code>
    const m = p.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/)
    if (m) return <a key={k + i} href={m[2]} target="_blank" rel="noopener noreferrer">{m[1]}</a>
    if (p.length > 2 && p.startsWith('*') && p.endsWith('*')) return <em key={k + i}>{p.slice(1, -1)}</em>
    return p
  })
}

function Blocks({ s }: { s: string }) {
  const out: ReactNode[] = []
  const lines = s.split('\n')
  const UL = /^\s*[-*•]\s+/, OL = /^\s*\d+[.)]\s+/
  let i = 0
  while (i < lines.length) {
    const l = lines[i]
    if (!l.trim()) { i++; continue }
    const h = l.match(/^(#{1,3})\s+(.*)/)
    if (h) { out.push(<h4 key={i} className={`h${h[1].length}`}>{inline(h[2], 'h' + i)}</h4>); i++; continue }
    if (UL.test(l) || OL.test(l)) {
      const ordered = OL.test(l), re = ordered ? OL : UL, items: string[] = []
      while (i < lines.length && re.test(lines[i])) { items.push(lines[i].replace(re, '')); i++ }
      const L = ordered ? 'ol' : 'ul'
      out.push(<L key={'l' + i}>{items.map((t, j) => <li key={j}>{inline(t, 'li' + j)}</li>)}</L>)
      continue
    }
    const buf = [l]; i++
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s)/.test(lines[i]) && !UL.test(lines[i]) && !OL.test(lines[i])) { buf.push(lines[i]); i++ }
    out.push(<p key={'p' + i}>{buf.map((t, j) => <span key={j}>{j > 0 && <br />}{inline(t, 'p' + j)}</span>)}</p>)
  }
  return <>{out}</>
}

function Code({ raw }: { raw: string }) {
  const [ok, setOk] = useState(false)
  const m = raw.match(/^([\w+#-]*)\n/)
  const lang = m?.[1] || 'code'
  const body = m ? raw.slice(m[0].length) : raw
  return (
    <div className="cb">
      <div><span>{lang}</span>
        <button type="button" onClick={() => { navigator.clipboard?.writeText(body.replace(/\n$/, '')); setOk(true); setTimeout(() => setOk(false), 1400) }}>{ok ? 'Copied ✓' : 'Copy'}</button>
      </div>
      <pre><code>{body}</code></pre>
    </div>
  )
}

const Md = memo(function Md({ text }: { text: string }) {
  return <>{text.split('```').map((p, i) => (i % 2 ? <Code key={i} raw={p} /> : <Blocks key={i} s={p} />))}</>
})

// Types the reply out smoothly (fake streaming – the API returns the whole answer at once)
function Typed({ text, onTick, onDone }: { text: string; onTick: () => void; onDone: () => void }) {
  const [n, setN] = useState(0)
  const cb = useRef({ onTick, onDone }); cb.current = { onTick, onDone }
  useEffect(() => {
    const dur = Math.min(2800, Math.max(500, text.length * 8))
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur)
      setN(Math.ceil(p * text.length)); cb.current.onTick()
      if (p < 1) raf = requestAnimationFrame(tick); else cb.current.onDone()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [text])
  return <Md text={text.slice(0, n)} />
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function AiStudioPage() {
  const [tab, setTab] = useState<Tab>('chat')
  const [model, setModel] = useState<Model>('duckai')
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [typingId, setTypingId] = useState('')
  const [copied, setCopied] = useState('')
  const [atBottom, setAtBottom] = useState(true)
  const [vh, setVh] = useState<number | null>(null)

  const scroller = useRef<HTMLDivElement>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const abort = useRef<AbortController | null>(null)
  const stick = useRef(true)

  // Restore saved chat & model
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || '{}')
      if (Array.isArray(d.msgs)) setMsgs(d.msgs.slice(-40))
      if (d.model === 'duckai' || d.model === 'chatgpt') setModel(d.model)
    } catch {}
  }, [])
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ msgs: msgs.slice(-40), model })) } catch {}
  }, [msgs, model])

  // Always fit the visible screen, even when the mobile keyboard is open
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const fit = () => setVh(Math.round(vv.height))
    fit()
    vv.addEventListener('resize', fit)
    return () => vv.removeEventListener('resize', fit)
  }, [])

  const toBottom = useCallback((smooth = false) => {
    const el = scroller.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
  }, [])
  useEffect(() => { if (stick.current) toBottom(true) }, [msgs.length, sending, toBottom, vh])

  const onScroll = () => {
    const el = scroller.current
    if (!el) return
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 90
    stick.current = near
    setAtBottom(near)
  }

  const ask = useCallback(async (prompt: string, base: Msg[]) => {
    abort.current?.abort()
    const ac = new AbortController(); abort.current = ac
    setSending(true); stick.current = true
    let text = ''
    try {
      const res = await fetch('/api/ai', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ac.signal,
        body: JSON.stringify({ action: 'chat', model, prompt, history: base.slice(-6).map((m) => ({ role: m.role, text: m.text })) }),
      })
      const json = await res.json().catch(() => null)
      text = typeof json?.reply === 'string' && json.reply.trim() ? json.reply.trim() : 'සමාවෙන්න, දැන් network ප්‍රමාදයක්. නැවත උත්සාහ කරන්න!'
    } catch (e: any) {
      if (e?.name === 'AbortError') { setSending(false); return }
      text = 'Connection එක පරීක්ෂා කර නැවත උත්සාහ කරන්න.'
    }
    const m: Msg = { id: uid(), role: 'assistant', text, ts: Date.now() }
    setTypingId(m.id)
    setMsgs((p) => [...p, m])
    setSending(false)
  }, [model])

  const send = (custom?: string) => {
    const prompt = (custom ?? input).trim()
    if (!prompt || sending) return
    const um: Msg = { id: uid(), role: 'user', text: prompt, ts: Date.now() }
    const base = msgs
    setMsgs([...base, um]); setInput('')
    if (area.current) area.current.style.height = 'auto'
    ask(prompt, base)
  }

  const stop = () => { abort.current?.abort(); setTypingId(''); setSending(false) }

  const regenerate = () => {
    if (sending) return
    const last = [...msgs].reverse().findIndex((m) => m.role === 'user')
    if (last < 0) return
    const idx = msgs.length - 1 - last
    const base = msgs.slice(0, idx)
    setMsgs(msgs.slice(0, idx + 1))
    ask(msgs[idx].text, base)
  }

  const newChat = () => { stop(); setMsgs([]); setTypingId('') }
  const copy = (m: Msg) => { navigator.clipboard?.writeText(m.text); setCopied(m.id); setTimeout(() => setCopied(''), 1400) }

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 700) { e.preventDefault(); send() }
  }
  const grow = (el: HTMLTextAreaElement) => { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 140) + 'px' }

  const lastAi = [...msgs].reverse().find((m) => m.role === 'assistant')?.id

  /* ---------------- Remini ---------------- */
  const [imgUrl, setImgUrl] = useState('')
  const [scale, setScale] = useState<2 | 4>(2)
  const [busy, setBusy] = useState(false)
  const [out, setOut] = useState('')
  const [rErr, setRErr] = useState('')
  const [cmp, setCmp] = useState(50)
  const [srcOk, setSrcOk] = useState(true)

  const enhance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!imgUrl.trim() || busy) return
    setBusy(true); setRErr(''); setOut(''); setCmp(50)
    try {
      const res = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'remini', url: imgUrl.trim(), scale }) })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.ok || !json?.enhancedUrl) setRErr(json?.error || 'Photo enhancement failed.')
      else setOut(json.enhancedUrl)
    } catch { setRErr('Network error while enhancing photo.') } finally { setBusy(false) }
  }
  const saveImg = async () => {
    try {
      const b = await (await fetch(out)).blob()
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `HESHAN_OFC_HD_${scale}x.jpg`; a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 3000)
    } catch { window.open(out, '_blank', 'noopener') }
  }
  const paste = async () => { try { setImgUrl((await navigator.clipboard.readText()).trim()); setSrcOk(true) } catch {} }

  /* ---------------- UI ---------------- */
  return (
    <div className="ai" style={vh ? { height: vh } : undefined}>
      <style>{css}</style>

      <header className="top">
        <div className="row1">
          <Link href="/" className="back" aria-label="Home">←</Link>
          <div className="brand">
            <div className="orb">H</div>
            <div><b>HESHAN OFC <span>AI</span></b><small><i /> Online</small></div>
          </div>
          <div className="seg" role="tablist">
            <button role="tab" aria-selected={tab === 'chat'} className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>💬 Chat</button>
            <button role="tab" aria-selected={tab === 'remini'} className={tab === 'remini' ? 'on' : ''} onClick={() => setTab('remini')}>✨ HD</button>
          </div>
        </div>
        {tab === 'chat' && (
          <div className="row2">
            <div className="models">
              {MODELS.map((m) => <button key={m.id} className={model === m.id ? 'on' : ''} onClick={() => setModel(m.id)}>{m.label}<em>{m.tag}</em></button>)}
            </div>
            {msgs.length > 0 && <button className="new" onClick={newChat}>＋ New</button>}
          </div>
        )}
      </header>

      {tab === 'chat' ? (
        <>
          <div className="scroll" ref={scroller} onScroll={onScroll}>
            <div className="list">
              {msgs.length === 0 && (
                <div className="hero">
                  <div className="bigorb">H</div>
                  <h1>ආයුබෝවන්! 👋</h1>
                  <p>මම <b>HESHAN OFC AI</b> — දිනිදු හේෂාන් නිර්මාණය කළ AI සහායකයා. Movies, Music, Premium, Coding — ඕනෑම දෙයක් අහන්න!</p>
                  <div className="qgrid">
                    {QUICK.map((q) => (
                      <button key={q.title} onClick={() => send(q.prompt)}><span>{q.icon}</span><b>{q.title}</b><small>{q.sub}</small></button>
                    ))}
                  </div>
                </div>
              )}

              {msgs.map((m) => (
                <div key={m.id} className={`msg ${m.role}`}>
                  {m.role === 'assistant' && <div className="av">AI</div>}
                  <div className="bub">
                    {m.role === 'assistant' && <div className="meta"><span>HESHAN OFC AI</span><em>{hm(m.ts)}</em></div>}
                    <div className="txt">
                      {m.id === typingId
                        ? <Typed text={m.text} onTick={() => stick.current && toBottom()} onDone={() => setTypingId('')} />
                        : m.role === 'assistant' ? <Md text={m.text} /> : m.text}
                    </div>
                    {m.role === 'assistant' && m.id !== typingId && (
                      <div className="tools">
                        <button onClick={() => copy(m)}>{copied === m.id ? 'Copied ✓' : '⧉ Copy'}</button>
                        {m.id === lastAi && <button onClick={regenerate}>↻ Retry</button>}
                      </div>
                    )}
                    {m.role === 'user' && <div className="ut">{hm(m.ts)}</div>}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="msg assistant"><div className="av">AI</div>
                  <div className="bub dots"><span /><span /><span /></div>
                </div>
              )}
            </div>
          </div>

          {!atBottom && <button className="jump" onClick={() => { stick.current = true; toBottom(true) }} aria-label="Scroll to latest">↓</button>}

          <div className="barw">
            <div className="bar">
              <textarea ref={area} rows={1} value={input} placeholder="HESHAN OFC AI ගෙන් ඕනෑම දෙයක් අහන්න…" enterKeyHint="send"
                onChange={(e) => { setInput(e.target.value); grow(e.target) }} onKeyDown={onKey} />
              {sending
                ? <button className="send stop" onClick={stop} aria-label="Stop">■</button>
                : <button className="send" onClick={() => send()} disabled={!input.trim()} aria-label="Send">➤</button>}
            </div>
            <small>AI වැරදි දෙන්න පුළුවන්. Important දේවල් තහවුරු කරගන්න.</small>
          </div>
        </>
      ) : (
        <div className="rscroll">
          <div className="rbox">
            <span className="badge">HD UPSCALE</span>
            <h2>Photo Enhancer</h2>
            <p>Image link එකක් paste කරන්න — AI එකෙන් sharp & HD කරලා දෙනවා.</p>

            <form onSubmit={enhance} className="rform">
              <div className="urlrow">
                <input type="url" value={imgUrl} onChange={(e) => { setImgUrl(e.target.value); setSrcOk(true) }} placeholder="https://example.com/photo.jpg" required />
                <button type="button" onClick={paste}>Paste</button>
              </div>
              {imgUrl && srcOk && <img className="prev" src={imgUrl} alt="Preview" referrerPolicy="no-referrer" onError={() => setSrcOk(false)} />}
              <div className="scales">
                <button type="button" className={scale === 2 ? 'on' : ''} onClick={() => setScale(2)}>2x HD</button>
                <button type="button" className={scale === 4 ? 'on' : ''} onClick={() => setScale(4)}>4x Ultra HD</button>
              </div>
              <button type="submit" disabled={busy || !imgUrl.trim()} className="go">{busy ? <><b className="sp" /> Enhancing…</> : 'Enhance Photo ✨'}</button>
            </form>

            {rErr && <div className="err">{rErr}</div>}

            {out && (
              <div className="res">
                <div className="cmp">
                  <img src={out} alt="Enhanced" />
                  <img className="before" src={imgUrl} alt="Original" referrerPolicy="no-referrer" style={{ clipPath: `inset(0 ${100 - cmp}% 0 0)` }} />
                  <i style={{ left: `${cmp}%` }} />
                  <span className="lb l">Before</span><span className="lb r">After HD</span>
                  <input type="range" min={0} max={100} value={cmp} onChange={(e) => setCmp(Number(e.target.value))} aria-label="Compare before and after" />
                </div>
                <button onClick={saveImg} className="dlb">Download HD ↓</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
const css = `
.ai{position:fixed;inset:0;height:100dvh;width:100%;display:flex;flex-direction:column;overflow:hidden;z-index:20;color:#f8fafc;font-family:Inter,system-ui,-apple-system,sans-serif;
background:radial-gradient(900px 420px at 50% -8%,rgba(239,68,68,.2),transparent 60%),radial-gradient(600px 300px at 100% 100%,rgba(99,102,241,.12),transparent 60%),#05070d}
.ai *{box-sizing:border-box}.ai button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.top{flex:none;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;background:rgba(7,10,18,.82);border-bottom:1px solid rgba(255,255,255,.08);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);z-index:3}
.row1,.row2{max-width:880px;margin:0 auto;display:flex;align-items:center;gap:10px}.row2{margin-top:8px;justify-content:space-between}
.back{flex:none;width:36px;height:36px;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.07);color:#e2e8f0;text-decoration:none;font-size:18px}
.brand{flex:1;min-width:0;display:flex;align-items:center;gap:9px}
.orb{flex:none;width:36px;height:36px;border-radius:12px;display:grid;place-items:center;font-weight:900;background:linear-gradient(135deg,#ef4444,#991b1b);box-shadow:0 0 18px rgba(239,68,68,.45)}
.brand b{display:block;font-size:14.5px;font-weight:900;white-space:nowrap}.brand b span{color:#ef4444}
.brand small{display:flex;align-items:center;gap:5px;font-size:10.5px;color:#94a3b8;font-weight:600}.brand small i{width:6px;height:6px;border-radius:50%;background:#22c55e;box-shadow:0 0 8px #22c55e}
.seg{flex:none;display:flex;gap:3px;padding:3px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08)}
.seg button{padding:7px 12px;border-radius:9px;font-size:12px;font-weight:800;color:#94a3b8;transition:background .2s}.seg .on{background:#ef4444;color:#fff}
.models{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.models::-webkit-scrollbar{display:none}
.models button{flex:none;display:flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(15,23,42,.8);font-size:11px;font-weight:800;color:#cbd5e1}
.models em{font-style:normal;font-size:9px;color:#f87171}.models .on{border-color:#ef4444;background:rgba(239,68,68,.18);color:#fff}
.new{flex:none;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);font-size:11px;font-weight:800}
.scroll{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:16px 12px 8px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.list{max-width:880px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
.hero{text-align:center;padding:18px 4px 4px;animation:in .5s both}
@keyframes in{from{opacity:0;transform:translateY(10px)}}
.bigorb{width:72px;height:72px;margin:0 auto 14px;border-radius:24px;display:grid;place-items:center;font-size:32px;font-weight:900;background:linear-gradient(135deg,#ef4444,#7f1d1d);box-shadow:0 0 0 8px rgba(239,68,68,.1),0 0 40px rgba(239,68,68,.45);animation:fl 3.5s ease-in-out infinite}
@keyframes fl{50%{transform:translateY(-6px)}}
.hero h1{margin:0 0 6px;font-size:24px;font-weight:900}.hero p{margin:0 auto 18px;max-width:440px;font-size:13.5px;line-height:1.6;color:#94a3b8}.hero p b{color:#f87171}
.qgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:520px;margin:0 auto}
.qgrid button{display:flex;flex-direction:column;gap:3px;text-align:left;padding:13px;border-radius:16px;border:1px solid rgba(255,255,255,.09);background:linear-gradient(160deg,rgba(30,41,59,.8),rgba(15,23,42,.8));transition:transform .15s,border-color .2s}
.qgrid button:hover{border-color:rgba(239,68,68,.5)}.qgrid button:active{transform:scale(.97)}
.qgrid span{font-size:22px}.qgrid b{font-size:12.5px;font-weight:800}.qgrid small{font-size:10.5px;color:#94a3b8}
.msg{display:flex;gap:8px;align-items:flex-end;min-width:0;animation:in .3s both}.msg.user{justify-content:flex-end}
.av{flex:none;width:28px;height:28px;border-radius:10px;display:grid;place-items:center;background:linear-gradient(135deg,#ef4444,#7f1d1d);font-size:10px;font-weight:900}
.bub{max-width:min(86%,640px);min-width:0;padding:10px 14px;border-radius:18px;font-size:14px;line-height:1.6;overflow-wrap:anywhere}
.msg.user .bub{background:linear-gradient(135deg,#ef4444,#b91c1c);border-bottom-right-radius:5px;box-shadow:0 6px 18px rgba(239,68,68,.25);white-space:pre-wrap}
.msg.assistant .bub{background:rgba(15,23,42,.92);border:1px solid rgba(255,255,255,.09);border-bottom-left-radius:5px}
.meta{display:flex;justify-content:space-between;gap:12px;margin-bottom:5px;font-size:10px}.meta span{color:#f87171;font-weight:800}.meta em{font-style:normal;color:#64748b}
.ut{margin-top:3px;text-align:right;font-size:9.5px;color:rgba(255,255,255,.75)}
.txt p{margin:0 0 8px}.txt p:last-child{margin:0}
.txt h4{margin:10px 0 6px;font-weight:800}.txt .h1{font-size:17px}.txt .h2{font-size:15.5px}.txt .h3{font-size:14.5px;color:#fca5a5}
.txt ul,.txt ol{margin:6px 0 8px;padding-left:20px}.txt li{margin:3px 0}.txt a{color:#60a5fa}
.ic{padding:1px 6px;border-radius:5px;background:rgba(239,68,68,.16);color:#fca5a5;font:12px ui-monospace,monospace}
.cb{margin:8px 0;border-radius:12px;overflow:hidden;background:#02040a;border:1px solid rgba(255,255,255,.1)}
.cb>div{display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:rgba(255,255,255,.05);font-size:10.5px;color:#94a3b8;text-transform:uppercase;font-weight:700}
.cb button{padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.1);color:#e2e8f0;font-size:10.5px;font-weight:700;text-transform:none}
.cb pre{margin:0;padding:12px;overflow-x:auto;font:12px/1.55 ui-monospace,monospace;color:#e2e8f0}
.tools{display:flex;gap:6px;margin-top:8px}.tools button{padding:4px 10px;border-radius:8px;background:rgba(255,255,255,.07);font-size:11px;font-weight:700;color:#cbd5e1}.tools button:active{background:rgba(255,255,255,.14)}
.dots{display:flex;gap:5px;padding:14px 16px}.dots span{width:7px;height:7px;border-radius:50%;background:#ef4444;animation:b 1s infinite}.dots span:nth-child(2){animation-delay:.15s}.dots span:nth-child(3){animation-delay:.3s}
@keyframes b{0%,80%,100%{transform:translateY(0);opacity:.35}40%{transform:translateY(-5px);opacity:1}}
.jump{position:absolute;right:16px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:4;width:40px;height:40px;border-radius:50%;background:#ef4444;box-shadow:0 8px 22px rgba(239,68,68,.5);font-size:18px;animation:in .2s}
.barw{flex:none;padding:8px 12px calc(8px + env(safe-area-inset-bottom));background:linear-gradient(0deg,#05070d 60%,transparent)}
.bar{max-width:880px;margin:0 auto;display:flex;align-items:flex-end;gap:8px;padding:6px 6px 6px 14px;border-radius:22px;background:rgba(15,23,42,.96);border:1px solid rgba(255,255,255,.12);transition:border-color .2s,box-shadow .2s}
.bar:focus-within{border-color:rgba(239,68,68,.6);box-shadow:0 0 0 3px rgba(239,68,68,.14)}
.bar textarea{flex:1;min-width:0;max-height:140px;padding:9px 0;border:0;outline:0;resize:none;background:none;color:#fff;font:inherit;font-size:15px;line-height:1.45}
.send{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#ef4444,#b91c1c);font-size:15px;color:#fff;transition:transform .15s,opacity .2s}
.send:disabled{opacity:.35}.send:active{transform:scale(.9)}.send.stop{background:#334155}
.barw small{display:block;max-width:880px;margin:5px auto 0;text-align:center;font-size:10px;color:#64748b}
.rscroll{flex:1;min-height:0;overflow-y:auto;padding:18px 14px 40px;display:flex;justify-content:center;align-items:flex-start;-webkit-overflow-scrolling:touch}
.rbox{width:100%;max-width:540px;padding:20px;border-radius:24px;background:rgba(15,23,42,.9);border:1px solid rgba(255,255,255,.1);animation:in .4s both}
.badge{display:inline-block;padding:3px 10px;border-radius:999px;background:rgba(239,68,68,.16);border:1px solid rgba(239,68,68,.35);font-size:10px;font-weight:800;color:#fca5a5}
.rbox h2{margin:10px 0 4px;font-size:22px;font-weight:900}.rbox p{margin:0 0 16px;font-size:13px;color:#94a3b8}
.rform{display:flex;flex-direction:column;gap:10px}
.urlrow{display:flex;gap:8px}.urlrow input{flex:1;min-width:0;height:46px;padding:0 14px;border-radius:13px;border:1px solid rgba(255,255,255,.12);background:#04060b;color:#fff;font-size:14px;outline:0}
.urlrow input:focus{border-color:#ef4444}.urlrow button{flex:none;padding:0 16px;border-radius:13px;background:rgba(255,255,255,.09);font-size:12.5px;font-weight:800}
.prev{width:100%;max-height:220px;object-fit:contain;border-radius:14px;background:#04060b;border:1px solid rgba(255,255,255,.1)}
.scales{display:grid;grid-template-columns:1fr 1fr;gap:8px}.scales button{height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);font-size:13px;font-weight:800;color:#cbd5e1}
.scales .on{border-color:#ef4444;background:rgba(239,68,68,.18);color:#fff}
.go{height:48px;display:flex;align-items:center;justify-content:center;gap:8px;border-radius:14px;background:linear-gradient(135deg,#ef4444,#b91c1c);font-size:14.5px;font-weight:800;box-shadow:0 8px 24px rgba(239,68,68,.3)}.go:disabled{opacity:.5}
.sp{width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;animation:r .7s linear infinite}@keyframes r{to{transform:rotate(360deg)}}
.err{margin-top:12px;padding:10px 12px;border-radius:11px;font-size:12.5px;background:rgba(239,68,68,.15);border:1px solid rgba(239,68,68,.35);color:#fecaca}
.res{margin-top:16px;display:flex;flex-direction:column;gap:12px}
.cmp{position:relative;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.12);line-height:0;user-select:none}
.cmp img{width:100%;display:block}.cmp .before{position:absolute;inset:0;height:100%;object-fit:fill}
.cmp i{position:absolute;top:0;bottom:0;width:3px;margin-left:-1.5px;background:#fff;box-shadow:0 0 12px rgba(0,0,0,.6);pointer-events:none}
.cmp i::after{content:"↔";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:34px;height:34px;border-radius:50%;background:#fff;color:#000;display:grid;place-items:center;font-size:15px;line-height:1}
.lb{position:absolute;top:10px;padding:3px 9px;border-radius:999px;background:rgba(0,0,0,.65);font-size:10.5px;font-weight:800;line-height:1.4}.lb.l{left:10px}.lb.r{right:10px;background:#10b981}
.cmp input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
.dlb{height:48px;border-radius:14px;background:linear-gradient(135deg,#10b981,#059669);font-size:14px;font-weight:800}
@media (min-width:900px){.bub{font-size:14.5px}.qgrid{grid-template-columns:repeat(4,1fr);max-width:760px}}
@media (prefers-reduced-motion:reduce){.ai *{animation:none!important}}
`
