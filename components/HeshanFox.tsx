'use client'
import { useEffect, useState } from 'react'

type Props = {
  hideEyes?: boolean
  lookOffset?: number
  busy?: boolean
}

const CSS = `
.hf-wrap{
  position:relative;
  display:flex;
  justify-content:center;
  align-items:flex-end;
  height:132px;
  margin-bottom:-28px;
  z-index:6;
  pointer-events:none;
  user-select:none;
}
.hf-svg{
  width:184px;
  height:142px;
  overflow:visible;
  filter:drop-shadow(0 12px 24px rgba(0,0,0,0.65));
}
/* Idle living animation - continuous gentle breathing + head tilt */
.hf-head{
  transform-origin:92px 104px;
  animation:hf-breathe 3.8s ease-in-out infinite;
}
.hf-wrap.busy .hf-head{
  animation:hf-busy-bob 0.75s ease-in-out infinite;
}
/* Ear twitches */
.hf-ear-l{
  transform-origin:56px 52px;
  animation:hf-twitch-l 4.4s ease-in-out infinite;
}
.hf-ear-r{
  transform-origin:128px 52px;
  animation:hf-twitch-r 5.1s ease-in-out infinite;
}
/* Eye blinking + pupils following */
.hf-eye-blink{
  transform-origin:92px 72px;
  animation:hf-blink 4.2s infinite;
}
.hf-pupil{
  transition:transform 0.16s cubic-bezier(.2,.8,.2,1);
}
/* Paws covering eyes smoothly */
.hf-paw-l,.hf-paw-r{
  transition:transform 0.34s cubic-bezier(.34,1.56,.64,1);
}
.hf-wrap.hide .hf-paw-l{
  transform:translate(20px,-42px) rotate(22deg);
}
.hf-wrap.hide .hf-paw-r{
  transform:translate(-20px,-42px) rotate(-22deg);
}
/* Subtle floating warm embers */
.hf-glow-dot{
  animation:hf-ember 3.2s ease-in-out infinite;
}
.hf-glow-dot.d2{animation-delay:1.1s}
.hf-glow-dot.d3{animation-delay:2.1s}

@keyframes hf-breathe{
  0%,100%{transform:translateY(0) rotate(0deg) scale(1)}
  35%{transform:translateY(-4px) rotate(-1.5deg) scale(1.015)}
  70%{transform:translateY(-2px) rotate(1.5deg) scale(1.01)}
}
@keyframes hf-busy-bob{
  0%,100%{transform:translateY(0) rotate(-1deg)}
  50%{transform:translateY(-6px) rotate(1deg)}
}
@keyframes hf-twitch-l{
  0%,82%,100%{transform:rotate(0deg)}
  86%{transform:rotate(-10deg)}
  90%{transform:rotate(4deg)}
  94%{transform:rotate(-3deg)}
}
@keyframes hf-twitch-r{
  0%,78%,100%{transform:rotate(0deg)}
  82%{transform:rotate(11deg)}
  86%{transform:rotate(-4deg)}
  90%{transform:rotate(2deg)}
}
@keyframes hf-blink{
  0%,90%,100%{transform:scaleY(1)}
  94%{transform:scaleY(0.06)}
}
@keyframes hf-ember{
  0%,100%{opacity:0.2;transform:translateY(0) scale(0.8)}
  50%{opacity:0.95;transform:translateY(-6px) scale(1.2)}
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
      setIdleX((p) => (p === 0 ? 2.4 : p > 0 ? -2.4 : 0))
    }, 2400)
    return () => clearInterval(id)
  }, [])

  const px = hideEyes ? 0 : lookOffset !== 0 ? Math.max(-4.5, Math.min(4.5, lookOffset)) : idleX
  const py = hideEyes ? 1 : 0

  return (
    <>
      <style>{CSS}</style>
      <div className={`hf-wrap${hideEyes ? ' hide' : ''}${busy ? ' busy' : ''}`} aria-hidden="true">
        <svg viewBox="0 0 184 142" className="hf-svg">
          <defs>
            {/* Realistic Red Fox Fur Gradients */}
            <radialGradient id="rfFurMain" cx="50%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#fb923c" />
              <stop offset="45%" stopColor="#ea580c" />
              <stop offset="82%" stopColor="#c2410c" />
              <stop offset="100%" stopColor="#7c2d12" />
            </radialGradient>

            <linearGradient id="rfForehead" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fed7aa" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
            </linearGradient>

            <radialGradient id="rfWhiteCheek" cx="50%" cy="40%" r="70%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="65%" stopColor="#f1f5f9" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </radialGradient>

            <linearGradient id="rfEarDark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1b18" />
              <stop offset="55%" stopColor="#431407" />
              <stop offset="100%" stopColor="#9a3412" />
            </linearGradient>

            <linearGradient id="rfEarInner" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="60%" stopColor="#fdba74" />
              <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>

            <radialGradient id="rfEyeAmber" cx="42%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="45%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#78350f" />
            </radialGradient>

            <radialGradient id="rfNose" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#52525b" />
              <stop offset="50%" stopColor="#18181b" />
              <stop offset="100%" stopColor="#09090b" />
            </radialGradient>

            <linearGradient id="rfPaw" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#27272a" />
              <stop offset="65%" stopColor="#18181b" />
              <stop offset="100%" stopColor="#09090b" />
            </linearGradient>

            <filter id="rfSoftShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.2" floodColor="#000" floodOpacity="0.45" />
            </filter>
          </defs>

          {/* Subtle warm floating particles */}
          <circle cx="24" cy="48" r="2.2" fill="#fb923c" className="hf-glow-dot" />
          <circle cx="160" cy="36" r="2.8" fill="#fde047" className="hf-glow-dot d2" />
          <circle cx="166" cy="70" r="1.8" fill="#f97316" className="hf-glow-dot d3" />

          <g className="hf-head">
            {/* Left Realistic Ear */}
            <g className="hf-ear-l">
              <path
                d="M48 64 C40 42, 36 18, 42 12 C48 8, 66 24, 78 44 Z"
                fill="url(#rfEarDark)"
              />
              <path
                d="M52 56 C46 40, 44 24, 48 20 C52 17, 62 28, 70 43 Z"
                fill="url(#rfEarInner)"
              />
              {/* Soft ear tuft */}
              <path d="M50 52 Q56 46 62 50" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.65" />
            </g>

            {/* Right Realistic Ear */}
            <g className="hf-ear-r">
              <path
                d="M136 64 C144 42, 148 18, 142 12 C136 8, 118 24, 106 44 Z"
                fill="url(#rfEarDark)"
              />
              <path
                d="M132 56 C138 40, 140 24, 136 20 C132 17, 122 28, 114 43 Z"
                fill="url(#rfEarInner)"
              />
              <path d="M134 52 Q128 46 122 50" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.65" />
            </g>

            {/* Base Fox Head Shape with Fluffy Cheeks */}
            <path
              d="M36 74 C38 46, 62 34, 92 34 C122 34, 146 46, 148 74 C150 86, 158 92, 144 102 C130 112, 112 118, 92 118 C72 118, 54 112, 40 102 C26 92, 34 86, 36 74 Z"
              fill="url(#rfFurMain)"
              filter="url(#rfSoftShadow)"
            />

            {/* Soft Forehead Light */}
            <ellipse cx="92" cy="54" rx="34" ry="18" fill="url(#rfForehead)" />

            {/* Fluffy White Lower Cheeks */}
            <path
              d="M36 86 C48 80, 68 86, 82 104 C86 109, 90 114, 92 118 C72 118, 52 111, 40 102 C31 95, 32 90, 36 86 Z"
              fill="url(#rfWhiteCheek)"
            />
            <path
              d="M148 86 C136 80, 116 86, 102 104 C98 109, 94 114, 92 118 C112 118, 132 111, 144 102 C153 95, 152 90, 148 86 Z"
              fill="url(#rfWhiteCheek)"
            />

            {/* White Snout Bridge */}
            <ellipse cx="92" cy="100" rx="22" ry="16" fill="url(#rfWhiteCheek)" />

            {/* Soft Cheek Fur Lines */}
            <path d="M44 96 Q56 94 64 98" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.7" />
            <path d="M140 96 Q128 94 120 98" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.7" />

            {/* Subtle Fur Texture Strokes on Forehead */}
            <path d="M84 44 Q92 40 100 44" stroke="#7c2d12" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.25" />
            <path d="M78 52 Q92 48 106 52" stroke="#fed7aa" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.3" />

            {/* Eyes */}
            {hideEyes ? (
              <>
                <path d="M60 74 Q70 79 80 73" stroke="#18181b" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                <path d="M104 73 Q114 79 124 74" stroke="#18181b" strokeWidth="3.5" strokeLinecap="round" fill="none" />
              </>
            ) : (
              <g className="hf-eye-blink">
                {/* Dark fox eyeliner */}
                <ellipse cx="70" cy="73" rx="11.5" ry="10" fill="#18181b" />
                <ellipse cx="114" cy="73" rx="11.5" ry="10" fill="#18181b" />

                {/* Amber Iris */}
                <circle cx="70" cy="73" r="8.5" fill="url(#rfEyeAmber)" />
                <circle cx="114" cy="73" r="8.5" fill="url(#rfEyeAmber)" />

                {/* Moving Pupils + Glossy Reflections */}
                <g className="hf-pupil" style={{ transform: `translate(${px}px, ${py}px)` }}>
                  <ellipse cx="70" cy="73" rx="4.2" ry="6.2" fill="#09090b" />
                  <ellipse cx="114" cy="73" rx="4.2" ry="6.2" fill="#09090b" />
                  <circle cx="67.5" cy="69.5" r="2.6" fill="#fff" />
                  <circle cx="111.5" cy="69.5" r="2.6" fill="#fff" />
                  <circle cx="72.5" cy="76" r="1.2" fill="#fff" opacity="0.8" />
                  <circle cx="116.5" cy="76" r="1.2" fill="#fff" opacity="0.8" />
                </g>
              </g>
            )}

            {/* Realistic Glossy Nose */}
            <path
              d="M81 91 C81 86, 103 86, 103 91 C103 96, 96 101, 92 101 C88 101, 81 96, 81 91 Z"
              fill="url(#rfNose)"
            />
            <ellipse cx="88" cy="89.5" rx="3.8" ry="1.8" fill="#fff" opacity="0.45" />

            {/* Subtle Smile */}
            <path
              d="M84 103 Q92 109 100 103"
              stroke="#27272a"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
            <line x1="92" y1="101" x2="92" y2="105.5" stroke="#27272a" strokeWidth="2" strokeLinecap="round" />

            {/* Left Dark Fox Paw gripping card edge */}
            <g className="hf-paw-l" filter="url(#rfSoftShadow)">
              <rect x="44" y="106" width="28" height="24" rx="12" fill="url(#rfPaw)" />
              <ellipse cx="58" cy="113" rx="9" ry="4" fill="rgba(255,255,255,0.08)" />
              <line x1="53" y1="112" x2="53" y2="124" stroke="rgba(255,255,255,0.16)" strokeWidth="1.8" strokeLinecap="round" />
              <line x1="63" y1="112" x2="63" y2="124" stroke="rgba(255,255,255,0.16)" strokeWidth="1.8" strokeLinecap="round" />
            </g>

            {/* Right Dark Fox Paw gripping card edge */}
            <g className="hf-paw-r" filter="url(#rfSoftShadow)">
              <rect x="112" y="106" width="28" height="24" rx="12" fill="url(#rfPaw)" />
              <ellipse cx="126" cy="113" rx="9" ry="4" fill="rgba(255,255,255,0.08)" />
              <line x1="121" y1="112" x2="121" y2="124" stroke="rgba(255,255,255,0.16)" strokeWidth="1.8" strokeLinecap="round" />
              <line x1="131" y1="112" x2="131" y2="124" stroke="rgba(255,255,255,0.16)" strokeWidth="1.8" strokeLinecap="round" />
            </g>
          </g>
        </svg>
      </div>
    </>
  )
}
