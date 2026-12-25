'use client'
import { useEffect, useState } from 'react'

type Props = {
  /** password input එක focus වෙලාද කියලා (අත් දෙකෙන් ඇස් වහගන්න) */
  hideEyes?: boolean
  /** email/text input එකේ දිග (ඇස් වමේ ඉඳන් දකුණට යන්න) */
  lookOffset?: number
  /** download වෙන වෙලාවට හෝ loading වෙන වෙලාවට */
  busy?: boolean
}

const CSS = `
.hf-wrap{
  position:relative;
  display:flex;
  justify-content:center;
  align-items:flex-end;
  height:118px;
  margin-bottom:-24px;
  z-index:5;
  pointer-events:none;
  user-select:none;
}
.hf-svg{
  width:160px;
  height:126px;
  overflow:visible;
  filter:drop-shadow(0 10px 24px rgba(239,68,68,0.28));
}
.hf-body{
  transform-origin:80px 88px;
  animation:hf-float 3.4s ease-in-out infinite;
}
.hf-wrap.busy .hf-body{
  animation:hf-float 0.85s ease-in-out infinite;
}
.hf-ear-l{
  transform-origin:52px 46px;
  animation:hf-ear-twitch-l 5.2s ease-in-out infinite;
}
.hf-ear-r{
  transform-origin:108px 46px;
  animation:hf-ear-twitch-r 5.8s ease-in-out infinite;
}
.hf-eye-group{
  transition:transform 0.18s cubic-bezier(.2,.8,.2,1);
}
.hf-blink{
  transform-origin:80px 66px;
  animation:hf-blink-anim 4.4s infinite;
}
.hf-paw-l,.hf-paw-r{
  transition:transform 0.28s cubic-bezier(.34,1.56,.64,1);
}
.hf-wrap.hide .hf-paw-l{
  transform:translate(18px,-36px) rotate(18deg);
}
.hf-wrap.hide .hf-paw-r{
  transform:translate(-18px,-36px) rotate(-18deg);
}
.hf-spark{
  animation:hf-twinkle 2.6s ease-in-out infinite;
}
.hf-spark.s2{
  animation-delay:1.2s;
}
@keyframes hf-float{
  0%,100%{transform:translateY(0)}
  50%{transform:translateY(-5px)}
}
@keyframes hf-ear-twitch-l{
  0%,86%,100%{transform:rotate(0deg)}
  90%{transform:rotate(-8deg)}
  94%{transform:rotate(3deg)}
}
@keyframes hf-ear-twitch-r{
  0%,82%,100%{transform:rotate(0deg)}
  86%{transform:rotate(9deg)}
  90%{transform:rotate(-2deg)}
}
@keyframes hf-blink-anim{
  0%,92%,100%{transform:scaleY(1)}
  95%{transform:scaleY(0.08)}
}
@keyframes hf-twinkle{
  0%,100%{opacity:0.25;transform:scale(0.8)}
  50%{opacity:1;transform:scale(1.18)}
}
`

export default function HeshanFox({
  hideEyes = false,
  lookOffset = 0,
  busy = false,
}: Props) {
  const [idleX, setIdleX] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setIdleX((p) => (p === 0 ? 1.8 : p > 0 ? -1.8 : 0))
    }, 2800)
    return () => clearInterval(id)
  }, [])

  const tx = hideEyes ? 0 : lookOffset !== 0 ? Math.max(-5, Math.min(5, lookOffset)) : idleX
  const ty = hideEyes ? 2 : 0
  const eyeColor = busy ? '#facc15' : '#ef4444'

  return (
    <>
      <style>{CSS}</style>
      <div className={`hf-wrap${hideEyes ? ' hide' : ''}${busy ? ' busy' : ''}`} aria-hidden="true">
        <svg viewBox="0 0 160 126" className="hf-svg">
          <defs>
            <linearGradient id="hfFur" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f2937" />
              <stop offset="60%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
            <linearGradient id="hfRed" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f87171" />
              <stop offset="50%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
            <linearGradient id="hfCheek" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <filter id="hfGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.8" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle cx="20" cy="40" r="2.2" fill="#ef4444" className="hf-spark" />
          <circle cx="140" cy="30" r="2.6" fill="#facc15" className="hf-spark s2" />
          <circle cx="146" cy="60" r="1.8" fill="#f87171" className="hf-spark" />

          <g className="hf-body">
            <g className="hf-ear-l">
              <path d="M42 56 L36 14 L68 38 Z" fill="url(#hfFur)" stroke="url(#hfRed)" strokeWidth="2.8" strokeLinejoin="round" />
              <path d="M44 48 L41 24 L61 39 Z" fill="url(#hfRed)" opacity="0.85" />
            </g>

            <g className="hf-ear-r">
              <path d="M118 56 L124 14 L92 38 Z" fill="url(#hfFur)" stroke="url(#hfRed)" strokeWidth="2.8" strokeLinejoin="round" />
              <path d="M116 48 L119 24 L99 39 Z" fill="url(#hfRed)" opacity="0.85" />
            </g>

            <path
              d="M34 62 C36 42, 56 32, 80 32 C104 32, 124 42, 126 62 C127 72, 134 76, 126 84 C114 96, 98 102, 80 102 C62 102, 46 96, 34 84 C26 76, 33 72, 34 62 Z"
              fill="url(#hfFur)"
              stroke="url(#hfRed)"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />

            <path d="M38 76 C50 76, 62 84, 72 96 C58 98, 44 92, 35 83 Z" fill="url(#hfCheek)" opacity="0.7" />
            <path d="M122 76 C110 76, 98 84, 88 96 C102 98, 116 92, 125 83 Z" fill="url(#hfCheek)" opacity="0.7" />
            <path d="M80 38 L76 48 L80 45 L84 48 Z" fill="#facc15" opacity="0.9" />

            <g className="hf-eye-group" style={{ transform: `translate(${tx}px, ${ty}px)` }}>
              {hideEyes ? (
                <>
                  <path d="M54 66 Q62 71 70 66" stroke="#ef4444" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                  <path d="M90 66 Q98 71 106 66" stroke="#ef4444" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                </>
              ) : (
                <g className="hf-blink">
                  <path d="M52 62 C58 58, 68 61, 71 69 C64 72, 54 70, 52 62 Z" fill={eyeColor} filter="url(#hfGlow)" />
                  <path d="M108 62 C102 58, 92 61, 89 69 C96 72, 106 70, 108 62 Z" fill={eyeColor} filter="url(#hfGlow)" />
                  <circle cx="59" cy="63" r="2.2" fill="#fff" />
                  <circle cx="97" cy="63" r="2.2" fill="#fff" />
                </g>
              )}

              <path d="M74 82 L86 82 L80 89 Z" fill="#020617" stroke="#f87171" strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M72 91 Q80 96 88 91" stroke="#f87171" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.85" />
            </g>

            <g className="hf-paw-l">
              <rect x="42" y="94" width="24" height="20" rx="10" fill="#1e293b" stroke="#ef4444" strokeWidth="2.2" />
              <line x1="50" y1="98" x2="50" y2="110" stroke="rgba(255,255,255,0.2)" strokeWidth="2" strokeLinecap="round" />
              <line x1="58" y1="98" x2="58" y2="110" stroke="rgba(255,255,255,0.2)" strokeWidth="2" strokeLinecap="round" />
            </g>

            <g className="hf-paw-r">
              <rect x="94" y="94" width="24" height="20" rx="10" fill="#1e293b" stroke="#ef4444" strokeWidth="2.2" />
              <line x1="102" y1="98" x2="102" y2="110" stroke="rgba(255,255,255,0.2)" strokeWidth="2" strokeLinecap="round" />
              <line x1="110" y1="98" x2="110" y2="110" stroke="rgba(255,255,255,0.2)" strokeWidth="2" strokeLinecap="round" />
            </g>
          </g>
        </svg>
      </div>
    </>
  )
}
