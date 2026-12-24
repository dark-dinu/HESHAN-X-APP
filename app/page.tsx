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
    <path d="m10 9.5 5 2.5-5 2.5v-5Z" />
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
    <circle cx="17.2" cy="6.8" r=".6" fill="currentColor" />
  </Svg>
)
const IconFacebook = (p: IconProps) => (
  <Svg {...p}>
    <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z" />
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
  twitter: IconX,
  x: IconX,
  whatsapp: IconChat,
}

const PlatIcon = memo(function PlatIcon({ id }: { id: string }) {
  const Cmp = PLATFORM_ICONS[id.toLowerCase()] || IconDownload
  return <Cmp size={17} />
})

/* ------------------------------------------------------------------ */
/*  Scoped styles (transform / opacity only → smooth, no layout jank)  */
/* ------------------------------------------------------------------ */

const CSS = `
.x-ico{display:inline-block;vertical-align:-0.2em;flex:none}
.plats button i{display:inline-flex;align-items:center;justify-content:center}
.plats button,.fmt button,.x-press{-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:transform .18s cubic-bezier(.2,.8,.2,1),background-color .25s,border-color .25s,color .25s,box-shadow .25s,opacity .25s}
.plats button:active,.fmt button:active,.x-press:active,.btn:active,.action-chip:active{transform:scale(.95)}
.plats button.on i svg{animation:x-pop .45s cubic-bezier(.34,1.56,.64,1)}
.hero-tag,h1,.sub,.plats,.box,.vip-gold-card,.x-quota{will-change:auto}
h1 em{display:inline-block;animation:x-swap .5s cubic-bezier(.2,.8,.2,1) both}

/* top user badge wrapper */
.x-top-user{display:flex;justify-content:center;margin:0 auto 14px}

/* quota bar */
.x-quota{position:relative;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;max-width:680px;margin:0 auto 14px;padding:11px 14px 14px;border-radius:16px;font-size:12.5px;overflow:hidden;background:rgba(15,23,42,.78);border:1px solid rgba(255,255,255,.09);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);contain:layout paint}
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

/* buttons */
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
}
.x-btn:focus-visible,.vip-feat-item:focus-visible,.plats button:focus-visible,.fmt button:focus-visible{outline:2px solid #fde047;outline-offset:2px}

/* vip showcase */
.x-vip-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.x-vip-title{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:800;color:#facc15;letter-spacing:.04em}
.vip-feat-item{text-align:left;transition:transform .25s cubic-bezier(.2,.8,.2,1),border-color .25s,background-color .25s;animation:x-rise .55s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--n,0)*70ms + 250ms)}
.x-feat-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.x-feat-ico{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px;color:#facc15;background:rgba(250,204,21,.12);border:1px solid rgba(250,204,21,.25);transition:transform .25s cubic-bezier(.34,1.56,.64,1)}
.x-badge{display:inline-flex;align-items:center;gap:4px;font-size:9.5px;font-weight:800;padding:3px 8px;border-radius:999px;background:rgba(250,204,21,.18);color:#facc15}
.x-feat-title{font-size:13px;font-weight:700;color:#fff;margin-bottom:2px}
.x-feat-desc{font-size:11px;color:#94a3b8;line-height:1.4}

/* download button content */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px}

/* result entry */
.box>*:last-child{animation:x-rise .45s cubic-bezier(.2,.8,.2,1) both}

@keyframes x-pop{0%{transform:scale(.6);opacity:.4}60%{transform:scale(1.15)}100%{transform:scale(1);opacity:1}}
@keyframes x-swap{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}
@keyframes x-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes x-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px) rotate(-4deg)}}
@keyframes x-shine{0%,60%{transform:translateX(-120%)}100%{transform:translateX(120%)}}

@media (prefers-reduced-motion:reduce){
 .x-btn-gold::after,.x-vip-on svg,.plats button.on i svg,.x-num,h1 em,.vip-feat-item,.box>*:last-child{animation:none!important}
 .x-meter>span,.x-press,.x-feat-ico{transition:none!important}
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

      // Top User count එක update කරනවා (Developer exclude වෙන්නේ /api/top-user එකේදී)
      fetch('/api/top-user', { method: 'POST' })
        .then(() => window.dispatchEvent(new Event('heshan-download')))
        .catch(() => {})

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

      <div className="hero-tag fade" style={{ ['--i' as any]: 0 }}>
        <span /> {t('brandSub')}
      </div>
      <h1 className="fade" style={{ ['--i' as any]: 1 }}>
        {t('heroTitlePrefix')} <em key={plat.id}>{plat.name}</em> {t('heroTitleSuffix')}
      </h1>
      <p className="sub fade" style={{ ['--i' as any]: 2 }}>
        {t('heroSub')}
      </p>

      {/* Top Downloader Badge (Realistic Gold Medal) */}
      <div className="x-top-user fade" style={{ ['--i' as any]: 2 }}>
        <TopUserBadge />
      </div>

      {/* Daily Quota & VIP Status Bar */}
      <div className={`x-quota fade${tier === 'premium' ? ' vip' : ''}`} style={{ ['--i' as any]: 2 }}>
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

      {/* Platform Selector Grid */}
      <div className="plats fade" style={{ ['--i' as any]: 3 }}>
        {PLATFORMS.map((p) => (
          <button key={p.id} type="button" className={p.id === plat.id ? 'on' : ''} onClick={() => pick(p)}>
            <i>
              <PlatIcon id={p.id} />
            </i>
            {p.name}
          </button>
        ))}
      </div>

      {/* Main Downloader Box */}
      <form className="box fade" style={{ ['--i' as any]: 4 }} onSubmit={submit}>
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

      {/* VIP PRO SHOWCASE: Only visible to Normal/Guest users; hides automatically once Premium is unlocked */}
      {tier !== 'premium' && (
        <div className="vip-gold-card fade" style={{ ['--i' as any]: 5, marginTop: 18, borderRadius: 22, padding: 16 }}>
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

      {/* Gift Box Celebration Animation when Premium is Unlocked */}
      <VipGiftModal isPremium={tier === 'premium'} userKey={userIdentifier} />
    </>
  )
}

const busy = (b: boolean, u: string) => b || !u.trim()
