'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import type { AuthUser } from './AuthModal'
const AuthModal = dynamic(() => import('./AuthModal'), { ssr: false })
const AdminModal = dynamic(() => import('./AdminModal'), { ssr: false })
import Plans from './Plans'
import { LangCode, useI18n } from './I18nProvider'

type ExtendedUser = AuthUser & {
  plan?: 'normal' | 'premium'
  isOwner?: boolean
}

type ModeKey = 'downloader' | 'music' | 'movies' | 'images' | 'ai' | 'chat'
type InfoSheetType = 'vip' | 'contact' | 'privacy' | 'terms' | null

const NAV_ITEMS: {
  key: ModeKey
  href: string
  label: string
  desc: string
  badge: string
  accent: string
}[] = [
  { key: 'downloader', href: '/', label: 'Downloader', desc: 'TikTok, YT, FB & IG 4K', badge: 'FAST', accent: '#ef4444' },
  { key: 'music', href: '/music', label: 'Music Hub', desc: '320kbps HD Stream & MP3', badge: 'HD', accent: '#38bdf8' },
  { key: 'movies', href: '/movies', label: 'Movies & TV', desc: 'Sinhala Sub Movies & Series', badge: 'SUB', accent: '#f59e0b' },
  { key: 'images', href: '/images', label: 'Image Search', desc: '4K Wallpapers & HD Photos', badge: '4K', accent: '#a855f7' },
  { key: 'ai', href: '/ai', label: 'HESHAN AI', desc: 'Smart Chat & HD Photo Enhancer', badge: 'AI', accent: '#38bdf8' },
  { key: 'chat', href: '/chat', label: 'Community Chat', desc: '24h Auto-Delete Live Room', badge: '24H', accent: '#10b981' },
]

function ModeIcon({ mode, size = 18, active = false }: { mode: ModeKey; size?: number; active?: boolean }) {
  if (mode === 'downloader') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={active ? 'heshan-icon-bounce' : ''}>
        <path d="M12 3v12" />
        <path d="m7 10 5 5 5-5" />
        <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
      </svg>
    )
  }
  if (mode === 'music') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={active ? 'heshan-icon-wave' : ''}>
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
    )
  }
  if (mode === 'movies') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={active ? 'heshan-icon-pulse' : ''}>
        <rect x="2" y="3" width="20" height="18" rx="3" />
        <path d="M7 3v18M17 3v18M2 9h5M17 9h5M17 15h5M2 15h5" />
      </svg>
    )
  }
  if (mode === 'images') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={active ? 'heshan-icon-pulse' : ''}>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="m21 15-5-5L5 21" />
      </svg>
    )
  }
  if (mode === 'ai') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={active ? 'heshan-icon-pulse' : ''}>
        <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={active ? 'heshan-icon-pulse' : ''}>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      <circle cx="9.5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="12.5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function CrownIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ color: '#facc15', flexShrink: 0 }}>
      <path d="M2 19h20v2H2v-2zm1.5-11L7 12l5-7 5 7 3.5-4L19 17H5L3.5 8z" />
    </svg>
  )
}

function UserIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c1.8-3.6 5-5 8-5s6.2 1.4 8 5" />
    </svg>
  )
}

function Toggle({ on, onToggle, color = '#10b981' }: { on: boolean; onToggle: () => void; color?: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      style={{
        width: 42,
        height: 24,
        borderRadius: 999,
        border: 'none',
        padding: 3,
        cursor: 'pointer',
        background: on ? color : 'rgba(255,255,255,0.14)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: on ? 'flex-end' : 'flex-start',
        transition: 'background 0.22s ease',
        boxShadow: on ? `0 0 12px ${color}66` : 'none',
      }}
    >
      <span
        style={{
          width: 18,
          height: 18,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 2px 5px rgba(0,0,0,0.35)',
          transition: 'transform 0.2s ease',
        }}
      />
    </button>
  )
}

export default function Nav() {
  const path = usePathname()
  const {
    lang,
    setLang,
    t,
    animationsOn,
    setAnimationsOn,
    snowOn,
    setSnowOn,
    dataSaver,
    setDataSaver,
    vipModalOpen,
    setVipModalOpen,
    vipFeatureName,
  } = useI18n()

  const [user, setUser] = useState<ExtendedUser | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [adminOpen, setAdminOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [navDropOpen, setNavDropOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [infoSheet, setInfoSheet] = useState<InfoSheetType>(null)

  const menuRef = useRef<HTMLDivElement>(null)
  const navDropRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/auth', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.user) setUser(d.user)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const locked = drawerOpen || vipModalOpen || !!infoSheet
    if (!locked) return

    const prevBodyOverflow = document.body.style.overflow
    const prevHtmlOverflow = document.documentElement.style.overflow
    const prevTouchAction = document.body.style.touchAction

    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    document.body.style.touchAction = 'none'

    return () => {
      document.body.style.overflow = prevBodyOverflow
      document.documentElement.style.overflow = prevHtmlOverflow
      document.body.style.touchAction = prevTouchAction
    }
  }, [drawerOpen, vipModalOpen, infoSheet])

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
      if (navDropRef.current && !navDropRef.current.contains(e.target as Node)) setNavDropOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const logout = async () => {
    setMenuOpen(false)
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    })
    setUser(null)
  }

  const isOwner = user?.isOwner || user?.email?.toLowerCase() === 'damiyamalinda@gmail.com'
  const isPremium = isOwner || user?.plan === 'premium'

  const currentItem =
    NAV_ITEMS.find((item) => (item.href === '/' ? path === '/' : path.startsWith(item.href))) ||
    NAV_ITEMS[0]

  const whatsappVipUrl = `https://wa.me/94705836838?text=${encodeURIComponent(
    `*Hello HESHAN OFC! 👑*\n\n` +
      `> *I want to upgrade my account* ( 7day / 30day / lifetime ) 💎\n\n\n` +
      `📧 *${user?.email || 'Guest User'}*\n\n` +
      `*to VIP Premium on* app.heshanofc.site\n` +
      `(Interested in: ${vipFeatureName})`
  )}`

  const whatsappDevUrl = `https://wa.me/94705836838?text=${encodeURIComponent(
    'Hello HESHAN OFC Developer! I am contacting from app.heshanofc.site.'
  )}`

  return (
    <>
      <style>{`
        @keyframes navMenuSpring {
          0% { opacity: 0; transform: translateX(-50%) translateY(-14px) scale(0.92); filter: blur(6px); }
          65% { opacity: 1; transform: translateX(-50%) translateY(2px) scale(1.01); filter: blur(0px); }
          100% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); filter: blur(0px); }
        }
        @keyframes navItemSlide {
          0% { opacity: 0; transform: translateY(-8px) scale(0.96); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes userDropSpring {
          0% { opacity: 0; transform: translateY(-10px) scale(0.94); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes drawerIn {
          from { transform: translateX(100%); opacity: 0.7; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes iconFloat { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(2px); } }
        @keyframes iconPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.12); } }
        .heshan-nav-drop { animation: navMenuSpring 0.34s cubic-bezier(0.16, 1, 0.3, 1) forwards; transform-origin: top center; }
        .heshan-nav-item-anim { opacity: 0; animation: navItemSlide 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .heshan-user-drop { animation: userDropSpring 0.24s cubic-bezier(0.16, 1, 0.3, 1) forwards; transform-origin: top right; }
        .drawer-backdrop {
          position: fixed !important;
          inset: 0 !important;
          z-index: 998 !important;
          background: rgba(2, 6, 23, 0.72) !important;
          backdrop-filter: blur(6px) !important;
          -webkit-backdrop-filter: blur(6px) !important;
          touch-action: none !important;
          overscroll-behavior: contain !important;
        }
        .heshan-drawer-v2 {
          position: fixed !important;
          top: 0 !important;
          right: 0 !important;
          bottom: 0 !important;
          height: 100dvh !important;
          max-height: 100dvh !important;
          width: min(86vw, 330px) !important;
          z-index: 999 !important;
          overflow-y: auto !important;
          overflow-x: hidden !important;
          overscroll-behavior: contain !important;
          -webkit-overflow-scrolling: touch !important;
          touch-action: pan-y !important;
          animation: drawerIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .heshan-drawer-v2 > * {
          flex-shrink: 0;
        }
        .heshan-icon-bounce { animation: iconFloat 1.8s ease-in-out infinite; }
        .heshan-icon-wave, .heshan-icon-pulse { animation: iconPulse 2.2s ease-in-out infinite; }
        .heshan-nav-opt { transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), background 0.2s ease, border-color 0.2s ease !important; }
        .heshan-nav-opt:hover { transform: translateX(3px); background: rgba(255, 255, 255, 0.06) !important; }
        .v2-dw-btn { transition: transform 0.16s ease, border-color 0.2s ease, background 0.2s ease; }
        .v2-dw-btn:active { transform: scale(0.96); }
      `}</style>

      <nav
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          padding: '10px 12px',
          flexWrap: 'nowrap',
        }}
      >
        {/* Left: Brand Logo */}
        <Link href="/" className="logo" style={{ whiteSpace: 'nowrap', fontSize: 15, fontWeight: 800, letterSpacing: '-0.3px', flexShrink: 0 }}>
          HESHAN <b>OFC</b>
        </Link>

        {/* Center: Mode Selector */}
        <div ref={navDropRef} style={{ position: 'relative', flexShrink: 0 }}>
          <button
            type="button"
            className="heshan-mode-btn"
            onClick={() => setNavDropOpen((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 999,
              border: navDropOpen ? '1px solid rgba(239, 68, 68, 0.8)' : '1px solid rgba(239, 68, 68, 0.42)',
              background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.22), rgba(15, 23, 42, 0.94))',
              color: '#fff',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: navDropOpen
                ? '0 0 0 3px rgba(239, 68, 68, 0.2), 0 10px 24px rgba(0, 0, 0, 0.6)'
                : '0 4px 16px rgba(239, 68, 68, 0.22)',
              transition: 'all 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ display: 'inline-flex', color: '#f87171' }}>
              <ModeIcon mode={currentItem.key} size={14} active />
            </span>
            <span>{currentItem.label}</span>
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                transform: navDropOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
                color: '#fca5a5',
              }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {navDropOpen && (
            <div
              className="heshan-nav-drop"
              style={{
                position: 'absolute',
                left: '50%',
                top: 'calc(100% + 10px)',
                width: 266,
                background: 'linear-gradient(180deg, rgba(13, 18, 34, 0.98), rgba(7, 10, 20, 0.99))',
                border: '1px solid rgba(239, 68, 68, 0.38)',
                borderRadius: 20,
                padding: 9,
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.92)',
                backdropFilter: 'blur(24px)',
                zIndex: 999,
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 10, fontWeight: 800, letterSpacing: '0.09em', color: '#64748b', padding: '3px 9px 2px', textTransform: 'uppercase' }}>
                <span>Select Mode</span>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444', boxShadow: '0 0 8px #ef4444' }} />
              </div>

              {NAV_ITEMS.map((item, index) => {
                const active = item.href === '/' ? path === '/' : path.startsWith(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setNavDropOpen(false)}
                    className="heshan-nav-opt heshan-nav-item-anim"
                    style={{
                      animationDelay: `${index * 40}ms`,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 11,
                      padding: '8px 11px',
                      borderRadius: 14,
                      textDecoration: 'none',
                      background: active ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.24), rgba(153, 27, 27, 0.14))' : 'rgba(255, 255, 255, 0.025)',
                      border: active ? '1px solid rgba(239, 68, 68, 0.55)' : '1px solid rgba(255, 255, 255, 0.06)',
                    }}
                  >
                    <div
                      style={{
                        width: 35,
                        height: 35,
                        borderRadius: 11,
                        background: active ? 'linear-gradient(135deg, #ef4444, #b91c1c)' : 'rgba(255, 255, 255, 0.06)',
                        color: active ? '#ffffff' : item.accent,
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <ModeIcon mode={item.key} size={17} active={active} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{item.label}</span>
                        <span style={{ fontSize: 9, fontWeight: 800, padding: '2px 6px', borderRadius: 6, background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
                          {item.badge}
                        </span>
                      </div>
                      <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.desc}
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Right: User Profile / Sign In + 3-Lines Menu */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {user ? (
            <div ref={menuRef} style={{ position: 'relative', flexShrink: 0 }}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  background: isOwner || isPremium ? 'rgba(250, 204, 21, 0.14)' : 'rgba(255, 255, 255, 0.07)',
                  border: isOwner || isPremium ? '1px solid rgba(250, 204, 21, 0.42)' : '1px solid rgba(255, 255, 255, 0.14)',
                  color: '#f8fafc',
                  padding: '6px 10px',
                  borderRadius: 999,
                  fontSize: 11.5,
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                }}
              >
                {isOwner || isPremium ? <CrownIcon size={13} /> : <UserIcon size={13} />}
                <span>{user.name.split(' ')[0]}</span>
              </button>

              {menuOpen && (
                <div
                  className="heshan-user-drop"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 'calc(100% + 8px)',
                    minWidth: 220,
                    background: '#0f172a',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: 16,
                    padding: 10,
                    boxShadow: '0 16px 40px rgba(0,0,0,0.75)',
                    zIndex: 999,
                  }}
                >
                  <div style={{ padding: '4px 8px 8px', borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: '#fff' }}>{user.name}</span>
                      <span
                        style={{
                          fontSize: 9.5,
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: 999,
                          background: isOwner ? 'rgba(250, 204, 21, 0.18)' : isPremium ? 'rgba(56, 189, 248, 0.18)' : 'rgba(148, 163, 184, 0.15)',
                          color: isOwner ? '#facc15' : isPremium ? '#38bdf8' : '#94a3b8',
                        }}
                      >
                        {isOwner ? 'OWNER' : isPremium ? 'VIP PRO' : 'NORMAL'}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 2 }}>
                      {user.email}
                    </div>
                  </div>

                  {!isPremium && (
                    <button
                      onClick={() => {
                        setMenuOpen(false)
                        setVipModalOpen(true)
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        background: 'linear-gradient(135deg, rgba(250, 204, 21, 0.22), rgba(245, 158, 11, 0.12))',
                        border: '1px solid rgba(250, 204, 21, 0.45)',
                        color: '#facc15',
                        padding: '8px 10px',
                        borderRadius: 10,
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                        marginBottom: 6,
                      }}
                    >
                      <CrownIcon size={14} />
                      <span>{t('upgradeVipCta')}</span>
                    </button>
                  )}

                  {isOwner && (
                    <button
                      onClick={() => {
                        setMenuOpen(false)
                        setAdminOpen(true)
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        background: 'rgba(250, 204, 21, 0.14)',
                        border: '1px solid rgba(250, 204, 21, 0.3)',
                        color: '#facc15',
                        padding: '8px 10px',
                        borderRadius: 10,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        marginBottom: 6,
                      }}
                    >
                      <CrownIcon size={14} />
                      <span>Owner Admin Panel</span>
                    </button>
                  )}

                  <button
                    onClick={logout}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      background: 'rgba(239, 68, 68, 0.12)',
                      border: 'none',
                      color: '#fca5a5',
                      padding: '8px 10px',
                      borderRadius: 10,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => setModalOpen(true)}
              style={{
                whiteSpace: 'nowrap',
                flexShrink: 0,
                background: 'linear-gradient(135deg, #2563eb, #38bdf8)',
                border: 'none',
                color: '#fff',
                padding: '6px 11px',
                borderRadius: 999,
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)',
              }}
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            aria-label="Open Menu"
            onClick={() => setDrawerOpen(true)}
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#f8fafc',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="7" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </nav>

      {/* UPGRADED V2 QUALITY DRAWER MENU */}
      {drawerOpen && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} />
          <aside
            className="drawer-panel right-drawer heshan-drawer-v2"
            style={{
              background: 'linear-gradient(180deg, rgba(16, 12, 22, 0.98) 0%, rgba(8, 10, 18, 0.99) 100%)',
              borderLeft: '1px solid rgba(239, 68, 68, 0.25)',
              boxShadow: '-24px 0 60px rgba(0,0,0,0.85)',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              padding: '16px 14px 36px',
              overflowY: 'auto',
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 17, fontWeight: 900, color: '#fff', letterSpacing: '-0.02em' }}>
                  HESHAN <span style={{ color: '#ef4444' }}>OFC</span>
                </div>
                <div style={{ fontSize: 10.5, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 8px #22c55e' }} />
                  Official App • app.heshanofc.site
                </div>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="v2-dw-btn"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 11,
                  background: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 800,
                }}
              >
                ✕
              </button>
            </div>

            {/* Developer Profile Card */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 11,
                padding: '11px 12px',
                borderRadius: 16,
                background: 'linear-gradient(135deg, rgba(239,68,68,0.18), rgba(15,23,42,0.85))',
                border: '1px solid rgba(239,68,68,0.32)',
              }}
            >
              <img
                src="https://files.catbox.moe/6k22ob.jpg"
                alt="Heshan OFC"
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid #ef4444',
                  boxShadow: '0 0 14px rgba(239,68,68,0.45)',
                  flexShrink: 0,
                }}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span>Dinidu Heshan</span>
                  <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 99, background: 'rgba(56,189,248,0.2)', color: '#38bdf8', fontWeight: 800 }}>
                    DEV
                  </span>
                </div>
                <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 2 }}>
                  Bot & Web Developer • HESHAN OFC
                </div>
              </div>
            </div>

            {/* Quick Mode Shortcuts */}
            <div>
              <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 8, paddingLeft: 2 }}>
                Quick Apps
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
                {NAV_ITEMS.map((item) => {
                  const active = item.href === '/' ? path === '/' : path.startsWith(item.href)
                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className="v2-dw-btn"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        padding: '10px 4px',
                        borderRadius: 14,
                        textDecoration: 'none',
                        background: active ? 'linear-gradient(135deg, rgba(239,68,68,0.28), rgba(153,27,27,0.18))' : 'rgba(255,255,255,0.035)',
                        border: active ? '1px solid rgba(239,68,68,0.6)' : '1px solid rgba(255,255,255,0.07)',
                        color: active ? '#fff' : '#cbd5e1',
                      }}
                    >
                      <span style={{ color: active ? '#fca5a5' : item.accent }}>
                        <ModeIcon mode={item.key} size={17} />
                      </span>
                      <span style={{ fontSize: 10.5, fontWeight: 700, textAlign: 'center' }}>{item.label.split(' ')[0]}</span>
                    </Link>
                  )
                })}
              </div>
            </div>

            {/* VIP Banner inside Menu */}
            {!isPremium && (
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false)
                  setVipModalOpen(true)
                }}
                className="vip-gold-card v2-dw-btn"
                style={{ width: '100%', padding: '12px 14px', borderRadius: 16, textAlign: 'left', cursor: 'pointer', color: '#fff' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 800, color: '#facc15' }}>
                  <CrownIcon size={15} />
                  <span>{t('upgradeVipCta')}</span>
                </div>
                <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 3 }}>
                  4K Ultra HD • 320kbps Audio • Zero Ads
                </div>
              </button>
            )}

            {/* SETTINGS SECTION */}
            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: 12 }}>
              <div style={{ fontSize: 10.5, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>
                ⚙️ {t('settings')}
              </div>

              {/* Language Switcher */}
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: '#e2e8f0', marginBottom: 6 }}>
                  🌐 {t('language')}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                  {(
                    [
                      { code: 'en', label: 'English' },
                      { code: 'si', label: 'සිංහල' },
                      { code: 'ar', label: 'العربية' },
                    ] as { code: LangCode; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setLang(item.code)}
                      className="v2-dw-btn"
                      style={{
                        padding: '7px 4px',
                        borderRadius: 10,
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: lang === item.code ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)',
                        background: lang === item.code ? 'linear-gradient(135deg, rgba(239,68,68,0.35), rgba(153,27,27,0.22))' : 'rgba(15, 23, 42, 0.7)',
                        color: lang === item.code ? '#fff' : '#94a3b8',
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Smooth Toggle Switches */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1' }}>✨ {t('animations')}</span>
                <Toggle on={animationsOn} onToggle={() => setAnimationsOn(!animationsOn)} color="#10b981" />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1' }}>❄️ {t('snowEffect')}</span>
                <Toggle on={snowOn} onToggle={() => setSnowOn(!snowOn)} color="#38bdf8" />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1' }}>⚡ {t('dataSaver')}</span>
                <Toggle on={dataSaver} onToggle={() => setDataSaver(!dataSaver)} color="#38bdf8" />
              </div>
            </div>

            {/* Social Links Row */}
            <div>
              <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 8, paddingLeft: 2 }}>
                Connect With Us
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 7 }}>
                {[
                  { label: 'Channel', href: 'https://whatsapp.com/channel/0029VbAQYhXDZ4Lfo9K5gh1V', bg: '#16a34a', icon: 'WA' },
                  { label: 'YouTube', href: 'https://www.youtube.com/@Heshan_DH', bg: '#dc2626', icon: 'YT' },
                  { label: 'TikTok', href: 'https://vt.tiktok.com/ZSgJSCL5k/', bg: '#1f2937', icon: 'TT' },
                  { label: 'Website', href: 'https://heshan.devofc.top', bg: '#2563eb', icon: 'WEB' },
                ].map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="v2-dw-btn"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      padding: '8px 4px',
                      borderRadius: 12,
                      textDecoration: 'none',
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.09)',
                      color: '#fff',
                    }}
                  >
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 9,
                        background: s.bg,
                        display: 'grid',
                        placeItems: 'center',
                        fontSize: 9.5,
                        fontWeight: 900,
                      }}
                    >
                      {s.icon}
                    </span>
                    <span style={{ fontSize: 9.5, fontWeight: 700, color: '#cbd5e1' }}>{s.label}</span>
                  </a>
                ))}
              </div>
            </div>

            {/* Action Links: Contact, Privacy, Policy */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <button
                type="button"
                className="v2-dw-btn"
                onClick={() => {
                  setDrawerOpen(false)
                  setInfoSheet('contact')
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: 'linear-gradient(135deg, rgba(16,185,129,0.22), rgba(5,150,105,0.12))',
                  border: '1px solid rgba(16, 185, 129, 0.4)',
                  color: '#ecfdf5',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span>📞 {t('contactDev')}</span>
                <span style={{ fontSize: 11, color: '#34d399', fontWeight: 800 }}>+94 70 583 6838 →</span>
              </button>

              <button
                type="button"
                className="v2-dw-btn"
                onClick={() => {
                  setDrawerOpen(false)
                  setInfoSheet('privacy')
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '11px 14px',
                  borderRadius: 14,
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  color: '#f1f5f9',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <span>🛡️ {t('privacyPolicy')}</span>
                <span style={{ color: '#64748b' }}>→</span>
              </button>

              <button
                type="button"
                className="v2-dw-btn"
                onClick={() => {
                  setDrawerOpen(false)
                  setInfoSheet('terms')
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '11px 14px',
                  borderRadius: 14,
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  color: '#f1f5f9',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <span>📜 {t('termsPolicy')}</span>
                <span style={{ color: '#64748b' }}>→</span>
              </button>
            </div>

            <div style={{ marginTop: 'auto', textAlign: 'center', fontSize: 10.5, color: '#64748b', paddingTop: 10 }}>
              Verified Official Domain: <strong style={{ color: '#94a3b8' }}>app.heshanofc.site</strong>
            </div>
          </aside>
        </>
      )}

      {/* VIP PREMIUM UPGRADE MODAL */}
      {vipModalOpen && (
        <div className="pro-modal-box" onClick={() => setVipModalOpen(false)}>
          <div className="pro-modal-card vip-gold-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(250, 204, 21, 0.2)', color: '#facc15', padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 800 }}>
                <CrownIcon size={14} /> HESHAN OFC VIP
              </span>
              <button onClick={() => setVipModalOpen(false)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', width: 28, height: 28, borderRadius: 8, cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            <h3 style={{ fontSize: 20, fontWeight: 800, color: '#fff', marginBottom: 6 }}>{t('vipModalTitle')}</h3>
            <p style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.55, marginBottom: 14 }}>{t('vipModalSub')}</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
              {[
                '🎬 4K 60fps Ultra HD Video Downloads',
                '🎵 320kbps Studio Lossless Audio & Spotify',
                '✨ Unlimited HESHAN AI Chat & 4K Photo Enhancer',
                '⚡ Zero Ads, Unlimited Daily Quota & Priority Servers',
                '👑 Verified Golden Crown Profile Badge',
              ].map((perk) => (
                <div key={perk} style={{ fontSize: 12.5, fontWeight: 600, color: '#f8fafc', background: 'rgba(0,0,0,0.35)', padding: '9px 12px', borderRadius: 12, border: '1px solid rgba(250, 204, 21, 0.2)' }}>
                  {perk}
                </div>
              ))}
            </div>

            <Plans />
            <a
              href={whatsappVipUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #facc15, #f59e0b)',
                color: '#090d16',
                fontWeight: 800,
                boxShadow: '0 8px 25px rgba(250, 204, 21, 0.4)',
              }}
            >
              👑 {t('vipWhatsappBtn')}
            </a>
          </div>
        </div>
      )}

      {/* CONTACT / PRIVACY / TERMS MODALS */}
      {infoSheet && (
        <div className="pro-modal-box" onClick={() => setInfoSheet(null)}>
          <div className="pro-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, color: '#fff' }}>
                {infoSheet === 'contact' && `📞 ${t('devModalTitle')}`}
                {infoSheet === 'privacy' && `🛡️ ${t('privacyPolicy')}`}
                {infoSheet === 'terms' && `📜 ${t('termsPolicy')}`}
              </h3>
              <button onClick={() => setInfoSheet(null)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', width: 28, height: 28, borderRadius: 8, cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            {infoSheet === 'contact' && (
              <div>
                <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.6, marginBottom: 14 }}>{t('devModalSub')}</p>
                <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, padding: 12, marginBottom: 14, fontSize: 12.5, color: '#e2e8f0' }}>
                  <div><strong>Developer:</strong> HESHAN OFC (Dinidu Heshan)</div>
                  <div style={{ marginTop: 4 }}><strong>Official Domain:</strong> app.heshanofc.site</div>
                  <div style={{ marginTop: 4 }}><strong>WhatsApp Hotline:</strong> +94 71 984 5166</div>
                </div>
                <a
                  href={whatsappDevUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                  style={{ width: '100%', background: 'linear-gradient(135deg, #10b981, #059669)' }}
                >
                  {t('chatWhatsapp')}
                </a>
              </div>
            )}

            {infoSheet === 'privacy' && (
              <div style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.65, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p><strong>1. Zero-Log Media Processing:</strong> app.heshanofc.site processes media links via encrypted proxy streams. We never sell or permanently store your personal download history.</p>
                <p><strong>2. Auto-Delete Community Rooms:</strong> All messages in Community Chat automatically self-destruct after 24 hours to guarantee maximum user privacy.</p>
                <p><strong>3. Account & Security:</strong> Authentication tokens are encrypted. You may request complete account deletion anytime via our official developer support (+94 71 984 5166).</p>
              </div>
            )}

            {infoSheet === 'terms' && (
              <div style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.65, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p><strong>1. Personal & Fair Use:</strong> HESHAN OFC is built for personal, educational, and authorized content backup purposes. Users must respect the copyright laws of their respective countries.</p>
                <p><strong>2. VIP Membership Policy:</strong> VIP accounts receive priority bandwidth, zero advertisements, and 4K/AI tools. Sharing VIP credentials publicly may result in automatic suspension.</p>
                <p><strong>3. DMCA & Takedowns:</strong> We do not host copyrighted video files on our servers; media is fetched directly from public CDNs upon user request.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {modalOpen && <AuthModal open={modalOpen} onClose={() => setModalOpen(false)} onSuccess={(u) => setUser(u)} />}
      {isOwner && adminOpen && <AdminModal open={adminOpen} onClose={() => setAdminOpen(false)} />}
    </>
  )
}
