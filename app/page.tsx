'use client'
import { FormEvent, ReactElement, ReactNode, memo, useEffect, useRef, useState } from 'react'
import { PLATFORMS, detectPlatform, PlatformConfig } from '@/config/platforms'
import CompactProgress from '@/components/CompactProgress'
import ResultCard from '@/components/ResultCard'
import LiveStats from '@/components/LiveStats'
import ChannelPromo from '@/components/ChannelPromo'
import FullScreenAdModal from '@/components/FullScreenAdModal'
import LimitShareModal from '@/components/LimitShareModal'
import VipGiftModal from '@/components/VipGiftModal'
import TopUserBadge from '@/components/TopUserBadge'
import { useDownloader } from '@/hooks/useDownloader'
import { useI18n } from '@/components/I18nProvider'
import {
  PlanTier,
  QuotaState,
  getQuotaState,
  getRemainingDownloads,
  getTotalLimit,
  recordDownloadUsage,
} from '@/lib/quota'

/* ------------------------------------------------------------------ */
/*  Icons (inline SVG – no emoji, no extra dependency)                 */
/* ------------------------------------------------------------------ */

type IconProps = { size?: number; className?: string }

function Svg({ size = 16, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

const IconBolt = (p: IconProps) => (
  <Svg {...p}>
    <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
  </Svg>
)
const IconCrown = (p: IconProps) => (
  <Svg {...p}>
    <path d="m3 7 4.5 4L12 4l4.5 7L21 7l-2 11H5L3 7Z" />
    <path d="M5 21h14" />
  </Svg>
)
const IconFilm = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <path d="M7 4v16M17 4v16M3 9h4M17 9h4M3 15h4M17 15h4" />
  </Svg>
)
const IconMusic = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 18V5l11-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="17" cy="16" r="3" />
  </Svg>
)
const IconSparkles = (p: IconProps) => (
  <Svg {...p}>
    <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
    <path d="M19 15v4M17 17h4M5 17v3M3.5 18.5h3" />
  </Svg>
)
const IconLayers = (p: IconProps) => (
  <Svg {...p}>
    <path d="m12 3 9 5-9 5-9-5 9-5Z" />
    <path d="m3 13 9 5 9-5" />
  </Svg>
)
const IconLock = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="11" width="16" height="10" rx="2.5" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </Svg>
)
const IconGift = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="8" width="18" height="4" rx="1" />
    <path d="M12 8v13M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
    <path d="M12 8S10.5 3 8 3a2.5 2.5 0 0 0 0 5h4Zm0 0s1.5-5 4-5a2.5 2.5 0 0 1 0 5h-4Z" />
  </Svg>
)
const IconDownload = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 20h16" />
  </Svg>
)
const IconYoutube = (p: IconProps) => (
  <Svg {...p}>
    <rect x="2.5" y="5" width="19" height="14" rx="4" />
    <path d="m10 9.5 5 2.5-5 2.5v-5Z" fill="currentColor" stroke="none" />
  </Svg>
)
const IconTikTok = (p: IconProps) => (
  <Svg {...p}>
    <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" />
    <path d="M14 3c.4 2.6 2.2 4.4 5 4.6" />
  </Svg>
)
const IconInstagram = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
  </Svg>
)
const IconFacebook = (p: IconProps) => (
  <Svg {...p}>
    <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z" fill="currentColor" stroke="none" />
  </Svg>
)
const IconSpotify = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M7.5 9.8c3-1 6.5-.8 9.2.6" />
    <path d="M8.2 12.6c2.5-.8 5.4-.6 7.6.5" />
    <path d="M8.9 15.2c2-.5 4.2-.4 6 .4" />
  </Svg>
)
const IconPinterest = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M9.5 19l1.8-6.5" />
    <path d="M11.3 12.5c-.5-1.2-.2-3 1.2-3.5 1.8-.6 3.3.8 2.8 2.8-.4 1.5-1.7 2.2-2.9 1.6" />
  </Svg>
)
const IconX = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 4l16 16M20 4 4 20" />
  </Svg>
)
const IconChat = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 20l1.4-4.2A8 8 0 1 1 8.3 18.7L4 20Z" />
    <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-.8.8c-.9-.4-1.7-1.2-2.1-2.1l.8-.8-1-2L9 9.5Z" />
  </Svg>
)

const PLATFORM_ICONS: Record<string, (p: IconProps) => ReactElement> = {
  youtube: IconYoutube,
  tiktok: IconTikTok,
  instagram: IconInstagram,
  facebook: IconFacebook,
  spotify: IconSpotify,
  pinterest: IconPinterest,
  twitter: IconX,
  x: IconX,
  whatsapp: IconChat,
}

const PLATFORM_BRAND_BG: Record<string, string> = {
  youtube: 'linear-gradient(135deg, #ef4444, #b91c1c)',
  tiktok: 'linear-gradient(135deg, #000000, #1f2937)',
  instagram: 'linear-gradient(135deg, #f58529, #dd2a7b 55%, #8134af)',
  facebook: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
  spotify: 'linear-gradient(135deg, #22c55e, #15803d)',
  pinterest: 'linear-gradient(135deg, #f43f5e, #be123c)',
  twitter: 'linear-gradient(135deg, #334155, #0f172a)',
  x: 'linear-gradient(135deg, #334155, #0f172a)',
  whatsapp: 'linear-gradient(135deg, #22c55e, #16a34a)',
}

const PlatIcon = memo(function PlatIcon({ id }: { id: string }) {
  const Cmp = PLATFORM_ICONS[id.toLowerCase()] || IconDownload
  return <Cmp size={19} />
})

/* ------------------------------------------------------------------ */
/*  Scoped V2 styles                                                   */
/* ------------------------------------------------------------------ */

const CSS = `
/* V2 Hero Section */
.v2-hero{
  text-align:center;
  max-width:560px;
  margin:4px auto 16px;
  padding:0 6px;
}
.v2-pill{
  display:inline-flex;
  align-items:center;
  gap:7px;
  padding:5px 12px;
  border-radius:999px;
  font-size:11px;
  font-weight:700;
  letter-spacing:.03em;
  color:#fecaca;
  background:rgba(239,68,68,.12);
  border:1px solid rgba(248,113,113,.28);
  margin-bottom:10px;
}
.v2-pill span{
  width:7px;
  height:7px;
  border-radius:50%;
  background:#ef4444;
  box-shadow:0 0 8px #ef4444;
  animation:x-pulse 2s infinite;
}
.v2-title{
  margin:0 0 8px;
  font-size:clamp(26px,7vw,40px);
  font-weight:900;
  line-height:1.12;
  letter-spacing:-0.03em;
  color:#ffffff;
}
.v2-title em{
  font-style:normal;
  background:linear-gradient(135deg,var(--a,#ef4444),var(--a2,#f97316));
  -webkit-background-clip:text;
  background-clip:text;
  color:transparent;
  display:inline-block;
  animation:x-swap .4s cubic-bezier(.2,.8,.2,1) both;
}
.v2-sub{
  margin:0 auto;
  max-width:410px;
  font-size:13px;
  line-height:1.5;
  color:#94a3b8;
  font-weight:500;
}

/* V2 Horizontal App Icon Strip */
.v2-plats{
  display:flex;
  gap:10px;
  overflow-x:auto;
  max-width:680px;
  margin:0 auto 14px;
  padding:4px 4px 10px;
  scrollbar-width:none;
  -webkit-overflow-scrolling:touch;
  scroll-snap-type:x proximity;
}
.v2-plats::-webkit-scrollbar{display:none}
.v2-plat{
  flex:0 0 auto;
  min-width:68px;
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:6px;
  padding:10px 8px 8px;
  border-radius:16px;
  border:1px solid rgba(255,255,255,.08);
  background:rgba(15,23,42,.62);
  color:#cbd5e1;
  font-size:11px;
  font-weight:700;
  cursor:pointer;
  scroll-snap-align:start;
  transition:transform .18s cubic-bezier(.2,.8,.2,1),border-color .22s,background .22s,box-shadow .22s,color .22s;
  -webkit-tap-highlight-color:transparent;
}
.v2-plat:active{transform:scale(.93)}
.v2-plat-ico{
  width:40px;
  height:40px;
  border-radius:13px;
  display:grid;
  place-items:center;
  color:#fff;
  box-shadow:0 6px 14px rgba(0,0,0,.35);
  transition:transform .22s cubic-bezier(.34,1.56,.64,1);
}
.v2-plat.on{
  color:#fff;
  border-color:color-mix(in srgb,var(--a,#ef4444) 68%,rgba(255,255,255,.2));
  background:linear-gradient(180deg,color-mix(in srgb,var(--a,#ef4444) 18%,rgba(15,23,42,.9)),rgba(15,23,42,.92));
  box-shadow:0 8px 22px -6px color-mix(in srgb,var(--a,#ef4444) 55%,transparent);
}
.v2-plat.on .v2-plat-ico{
  transform:scale(1.08);
}

/* Quota bar */
.x-quota{position:relative;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;max-width:680px;margin:0 auto 12px;padding:10px 14px 12px;border-radius:16px;font-size:12.5px;overflow:hidden;background:rgba(15,23,42,.74);border:1px solid rgba(255,255,255,.09);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);contain:layout paint}
.x-quota.vip{background:linear-gradient(135deg,rgba(250,204,21,.16),rgba(15,23,42,.9));border-color:rgba(250,204,21,.42)}
.x-quota-text{display:inline-flex;align-items:center;gap:7px;color:#cbd5e1;font-weight:600}
.x-quota-text svg{color:#facc15}
.x-num{display:inline-block;font-weight:800;animation:x-pop .4s cubic-bezier(.34,1.56,.64,1)}
.x-num.ok{color:#4ade80}.x-num.no{color:#f87171}
.x-bonus{color:#38bdf8;margin-left:6px}
.x-meter{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,.07)}
.x-meter>span{position:absolute;inset:0;transform-origin:left center;background:linear-gradient(90deg,#22c55e,#4ade80);transition:transform .6s cubic-bezier(.2,.8,.2,1),background .3s}
.x-meter.low>span{background:linear-gradient(90deg,#f97316,#f87171)}
.x-vip-on{display:inline-flex;align-items:center;gap:8px;color:#fbbf24;font-weight:800}
.x-vip-on svg{animation:x-float 2.6s ease-in-out infinite}
.x-actions{display:flex;align-items:center;gap:6px}

/* Buttons */
.x-btn{position:relative;display:inline-flex;align-items:center;gap:6px;border-radius:10px;font-size:11.5px;font-weight:700;cursor:pointer;overflow:hidden;line-height:1}
.x-btn-green{border:1px solid rgba(34,197,94,.35);background:rgba(34,197,94,.14);color:#4ade80;padding:6px 10px}
.x-btn-gold{border:1px solid rgba(250,204,21,.5);background:linear-gradient(135deg,#facc15,#f59e0b);color:#090d16;padding:6px 11px;font-weight:800;box-shadow:0 4px 12px rgba(250,204,21,.28)}
.x-btn-gold::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%);transform:translateX(-120%);animation:x-shine 3.6s ease-in-out 1.2s infinite}
.x-btn-pill{background:rgba(250,204,21,.18);border:1px solid rgba(250,204,21,.45);color:#fde047;padding:5px 11px;border-radius:999px;font-weight:800}
@media (hover:hover){
 .x-btn-green:hover{background:rgba(34,197,94,.24);transform:translateY(-1px)}
 .x-btn-gold:hover{transform:translateY(-1px);box-shadow:0 8px 20px rgba(250,204,21,.38)}
 .x-btn-pill:hover{background:rgba(250,204,21,.28);transform:translateY(-1px)}
 .vip-feat-item:hover{transform:translateY(-3px)}
 .vip-feat-item:hover .x-feat-ico{transform:scale(1.1) rotate(-4deg)}
 .v2-plat:hover{border-color:rgba(255,255,255,.22);transform:translateY(-2px)}
}
.x-btn:focus-visible,.vip-feat-item:focus-visible,.v2-plat:focus-visible,.fmt button:focus-visible{outline:2px solid #fde047;outline-offset:2px}

/* VIP showcase */
.x-vip-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.x-vip-title{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:800;color:#facc15;letter-spacing:.04em}
.vip-feat-item{text-align:left;transition:transform .25s cubic-bezier(.2,.8,.2,1),border-color .25s,background-color .25s;animation:x-rise .55s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--n,0)*70ms + 250ms)}
.x-feat-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.x-feat-ico{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px;color:#facc15;background:rgba(250,204,21,.12);border:1px solid rgba(250,204,21,.25);transition:transform .25s cubic-bezier(.34,1.56,.64,1)}
.x-badge{display:inline-flex;align-items:center;gap:4px;font-size:9.5px;font-weight:800;padding:3px 8px;border-radius:999px;background:rgba(250,204,21,.18);color:#facc15}
.x-feat-title{font-size:13px;font-weight:700;color:#fff;margin-bottom:2px}
.x-feat-desc{font-size:11px;color:#94a3b8;line-height:1.4}

/* Download button content */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px}
.box>*:last-child{animation:x-rise .45s cubic-bezier(.2,.8,.2,1) both}

@keyframes x-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.82)}}
@keyframes x-pop{0%{transform:scale(.6);opacity:.4}60%{transform:scale(1.15)}100%{transform:scale(1);opacity:1}}
@keyframes x-swap{from{opacity:0;transform:translateY(6px) scale(.98)}to{opacity:1;transform:none}}
@keyframes x-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes x-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px) rotate(-4deg)}}
@keyframes x-shine{0%,60%{transform:translateX(-120%)}100%{transform:translateX(120%)}}

@media (prefers-reduced-motion:reduce){
 .v2-pill span,.x-btn-gold::after,.x-vip-on svg,.x-num,.v2-title em,.vip-feat-item,.box>*:last-child{animation:none!important}
 .x-meter>span,.x-press,.x-feat-ico,.v2-plat,.v2-plat-ico{transition:none!important}
}
`

export default function HomePage() {
  const { t, openVipFor } = useI18n()
  const [plat, setPlat] = useState<PlatformConfig>(PLATFORMS[0])
  const [fmtIdx, setFmtIdx] = useState(0)
  const [url, setUrl] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const dl = useDownloader()

  const [tier, setTier] = useState<PlanTier>('guest')
  const [userIdentifier, setUserIdentifier] = useState<string>('')
  const [quota, setQuota] = useState<QuotaState>(() => getQuotaState())
  const [showAd, setShowAd] = useState(false)
  const [showLimitModal, setShowLimitModal] = useState(false)
  const prevBusyRef = useRef(false)

  useEffect(() => {
    setQuota(getQuotaState())

    const applyUser = (u: any) => {
      if (!u) return false
      const email = String(u.email || '').toLowerCase()
      const name = String(u.name || '').toUpperCase()
      const id = String(u._id || u.id || email || name)
      if (id) setUserIdentifier(id)

      if (
        email === 'damiyamalinda@gmail.com' ||
        u.isOwner ||
        u.plan === 'premium' ||
        u.role === 'owner' ||
        name === 'HESHAN'
      ) {
        setTier('premium')
      } else {
        setTier('normal')
      }
      return true
    }

    try {
      for (const k of ['heshan_user', 'user', 'auth_user']) {
        const raw = localStorage.getItem(k)
        if (raw && applyUser(JSON.parse(raw))) break
      }
    } catch {}

    Promise.allSettled([
      fetch('/api/auth/me', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/auth', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
    ]).then((results) => {
      for (const res of results) {
        if (res.status === 'fulfilled' && res.value) {
          const u = res.value.user || res.value
          if ((u?.email || u?.name) && applyUser(u)) return
        }
      }
    })
  }, [])

  useEffect(() => {
    if (prevBusyRef.current && !dl.busy && dl.result && !dl.error) {
      const finishedUrl = url.trim()
      const timer = setTimeout(() => {
        const { nextState, shouldShowAd } = recordDownloadUsage(tier, finishedUrl)
        setQuota(nextState)
        if (shouldShowAd) {
          setShowAd(true)
        }
      }, 1200)

      window.dispatchEvent(new Event('heshan-download'))
      return () => clearTimeout(timer)
    }
    prevBusyRef.current = dl.busy
  }, [dl.busy, dl.result, dl.error, tier, url])

  useEffect(() => {
    const s = document.documentElement.style
    s.setProperty('--a', plat.colorPrimary)
    s.setProperty('--a2', plat.colorSecondary)
  }, [plat])

  function pick(p: PlatformConfig) {
    setPlat(p)
    setFmtIdx(0)
    dl.reset()
  }

  function onInput(val: string) {
    setUrl(val)
    const d = detectPlatform(val)
    if (d && d.id !== plat.id) {
      setPlat(d)
      setFmtIdx(0)
      dl.reset()
    }
  }

  async function clip() {
    if (url) {
      setUrl('')
      dl.reset()
      inputRef.current?.focus()
      return
    }
    try {
      const text = await navigator.clipboard.readText()
      if (text) onInput(text)
    } catch {
      inputRef.current?.focus()
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!url.trim() || dl.busy) return

    const latest = getQuotaState()
    setQuota(latest)
    if (getRemainingDownloads(tier, latest) <= 0) {
      setShowLimitModal(true)
      return
    }

    dl.run({ url: url.trim(), platform: plat.id, format: plat.formats[fmtIdx]?.id || 'hd' })
  }

  const remaining = getRemainingDownloads(tier, quota)
  const totalLimit = getTotalLimit(tier, quota)
  const ratio = totalLimit > 0 ? Math.max(0, Math.min(1, remaining / totalLimit)) : 0

  const vipShowcase = [
    { icon: <IconFilm size={17} />, title: t('vip4kTitle'), desc: t('vip4kDesc') },
    { icon: <IconMusic size={17} />, title: t('vipAudioTitle'), desc: t('vipAudioDesc') },
    { icon: <IconSparkles size={17} />, title: t('vipAiTitle'), desc: t('vipAiDesc') },
    { icon: <IconLayers size={17} />, title: t('vipBatchTitle'), desc: t('vipBatchDesc') },
  ]

  return (
    <>
      <style>{CSS}</style>

      {/* Clean Centered V2 Hero Section */}
      <header className="v2-hero fade" style={{ ['--i' as any]: 0 }}>
        <div className="v2-pill">
          <span /> {t('brandSub')}
        </div>
        <h1 className="v2-title">
          {t('heroTitlePrefix')} <em key={plat.id}>{plat.name}</em> {t('heroTitleSuffix')}
        </h1>
        <p className="v2-sub">{t('heroSub')}</p>
      </header>

      {/* Daily Quota & VIP Status Bar */}
      <div className={`x-quota fade${tier === 'premium' ? ' vip' : ''}`} style={{ ['--i' as any]: 1 }}>
        {tier === 'premium' ? (
          <span className="x-vip-on">
            <IconCrown size={16} /> {t('vipActive')}
          </span>
        ) : (
          <>
            <span className="x-quota-text">
              <IconBolt size={15} /> {t('todayDownloads')}{' '}
              <strong key={remaining} className={`x-num ${remaining > 0 ? 'ok' : 'no'}`}>
                {remaining} / {totalLimit} {t('left')}
              </strong>
              {quota.bonus > 0 && <span className="x-bonus">({t('bonusActive')})</span>}
            </span>

            <div className="x-actions">
              {!quota.bonusClaimed && (
                <button type="button" className="x-btn x-btn-green x-press" onClick={() => setShowLimitModal(true)}>
                  <IconGift size={13} /> {t('freeBonusBtn')}
                </button>
              )}

              <button
                type="button"
                className="x-btn x-btn-gold x-press"
                onClick={() => openVipFor('Unlimited VIP Access')}
              >
                <IconCrown size={13} /> {t('unlockVip')}
              </button>
            </div>

            <div className={`x-meter${ratio <= 0.34 ? ' low' : ''}`} aria-hidden="true">
              <span style={{ transform: `scaleX(${ratio})` }} />
            </div>
          </>
        )}
      </div>

      {/* Horizontal Scrollable App Icons Bar */}
      <div className="v2-plats fade" style={{ ['--i' as any]: 2 }} role="tablist" aria-label="Platforms">
        {PLATFORMS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={p.id === plat.id}
            className={`v2-plat${p.id === plat.id ? ' on' : ''}`}
            onClick={() => pick(p)}
          >
            <span
              className="v2-plat-ico"
              style={{ background: PLATFORM_BRAND_BG[p.id.toLowerCase()] || 'linear-gradient(135deg,#334155,#0f172a)' }}
            >
              <PlatIcon id={p.id} />
            </span>
            <span>{p.name}</span>
          </button>
        ))}
      </div>

      {/* Main Downloader Box */}
      <form className="box fade" style={{ ['--i' as any]: 3 }} onSubmit={submit}>
        <div className="row">
          <div className="input-wrap">
            <input
              ref={inputRef}
              value={url}
              onChange={(e) => onInput(e.target.value)}
              placeholder={plat.placeholder}
              inputMode={plat.id === 'whatsapp' ? 'tel' : 'url'}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" className="action-chip" onClick={clip}>
              {url ? t('clear') : t('paste')}
            </button>
          </div>
          <button className="btn" type="submit" disabled={busy(dl.busy, url)}>
            {dl.busy ? (
              <span className="spin" />
            ) : (
              <>
                <IconDownload size={16} />
                {t('download')}
              </>
            )}
          </button>
        </div>

        <div className="fmt">
          {plat.formats.map((f, i) => (
            <button key={f.id} type="button" className={i === fmtIdx ? 'on' : ''} onClick={() => setFmtIdx(i)}>
              {f.label}
            </button>
          ))}
        </div>

        <CompactProgress percent={dl.pct} status={dl.stat} error={dl.error} />
        {dl.result && <ResultCard result={dl.result} icon={plat.icon} name={plat.name} />}
      </form>

      {/* VIP PRO SHOWCASE */}
      {tier !== 'premium' && (
        <div className="vip-gold-card fade" style={{ ['--i' as any]: 4, marginTop: 18, borderRadius: 22, padding: 16 }}>
          <div className="x-vip-head">
            <div className="x-vip-title">
              <IconCrown size={16} />
              <span>{t('vipShowcaseTitle')}</span>
            </div>
            <button type="button" className="x-btn x-btn-pill x-press" onClick={() => openVipFor('VIP Pro Studio')}>
              {t('unlockVip')}
            </button>
          </div>

          <div className="vip-feature-grid">
            {vipShowcase.map((item, n) => (
              <button
                key={item.title}
                type="button"
                className="vip-feat-item x-press"
                style={{ ['--n' as any]: n }}
                onClick={() => openVipFor(item.title)}
              >
                <div className="x-feat-top">
                  <span className="x-feat-ico">{item.icon}</span>
                  <span className="x-badge">
                    <IconLock size={10} /> {t('vipBadge')}
                  </span>
                </div>
                <div className="x-feat-title">{item.title}</div>
                <div className="x-feat-desc">{item.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Compact Top User Card */}
      <TopUserBadge />

      <LiveStats />

      {tier !== 'premium' && <ChannelPromo />}

      <FullScreenAdModal open={showAd && tier !== 'premium'} onClose={() => setShowAd(false)} />

      <LimitShareModal
        open={showLimitModal}
        tier={tier}
        quota={quota}
        onClose={() => setShowLimitModal(false)}
        onQuotaUpdate={(next) => setQuota(next)}
      />

      <VipGiftModal isPremium={tier === 'premium'} userKey={userIdentifier} />
    </>
  )
}

const busy = (b: boolean, u: string) => b || !u.trim()
