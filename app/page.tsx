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
/*  UI & Real Official Brand Icons                                     */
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

/* --- Real Official Brand Logos --- */
const IconYoutube = (p: IconProps) => (
  <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
)

const IconTikTok = (p: IconProps) => (
  <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
)

const IconInstagram = (p: IconProps) => (
  <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
  </svg>
)

const IconFacebook = (p: IconProps) => (
  <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
)

const IconSpotify = (p: IconProps) => (
  <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
  </svg>
)

const IconPinterest = (p: IconProps) => (
  <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z" />
  </svg>
)

const IconX = (p: IconProps) => (
  <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
  </svg>
)

const IconChat = (p: IconProps) => (
  <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824zm-3.423-14.416c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm.029 18.88c-1.161 0-2.305-.292-3.318-.844l-3.677.964.984-3.595c-.607-1.052-.927-2.246-.926-3.468.001-3.825 3.113-6.937 6.937-6.937 3.825 0 6.938 3.112 6.938 6.937 0 3.824-3.113 6.937-6.938 6.937z" />
  </svg>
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
  youtube: 'linear-gradient(135deg, #FF0000, #CC0000)',
  tiktok: 'linear-gradient(135deg, #000000, #161823)',
  instagram: 'linear-gradient(135deg, #f58529, #dd2a7b 55%, #8134af)',
  facebook: 'linear-gradient(135deg, #1877F2, #0d5fd3)',
  spotify: 'linear-gradient(135deg, #1DB954, #148c3e)',
  pinterest: 'linear-gradient(135deg, #E60023, #b3001b)',
  twitter: 'linear-gradient(135deg, #1e293b, #020617)',
  x: 'linear-gradient(135deg, #1e293b, #020617)',
  whatsapp: 'linear-gradient(135deg, #25D366, #128C7E)',
}

const PlatIcon = memo(function PlatIcon({ id }: { id: string }) {
  const Cmp = PLATFORM_ICONS[id.toLowerCase()] || IconDownload
  return <Cmp size={20} />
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
  min-width:70px;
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
  width:42px;
  height:42px;
  border-radius:13px;
  display:grid;
  place-items:center;
  color:#fff;
  box-shadow:0 6px 14px rgba(0,0,0,.38);
  transition:transform .22s cubic-bezier(.34,1.56,.64,1);
}
.v2-plat.on{
  color:#fff;
  border-color:color-mix(in srgb,var(--a,#ef4444) 68%,rgba(255,255,255,.22));
  background:linear-gradient(180deg,color-mix(in srgb,var(--a,#ef4444) 18%,rgba(15,23,42,.92)),rgba(15,23,42,.94));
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

      {/* Horizontal Scrollable Real App Icons Bar */}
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
