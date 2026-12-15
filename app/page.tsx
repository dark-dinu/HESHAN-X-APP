'use client'
import { FormEvent, useEffect, useRef, useState } from 'react'
import { PLATFORMS, detectPlatform, PlatformConfig } from '@/config/platforms'
import CompactProgress from '@/components/CompactProgress'
import ResultCard from '@/components/ResultCard'
import LiveStats from '@/components/LiveStats'
import ChannelPromo from '@/components/ChannelPromo'
import FullScreenAdModal from '@/components/FullScreenAdModal'
import LimitShareModal from '@/components/LimitShareModal'
import VipGiftModal from '@/components/VipGiftModal'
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

  const vipShowcase = [
    { icon: '🎬', title: t('vip4kTitle'), desc: t('vip4kDesc') },
    { icon: '🎵', title: t('vipAudioTitle'), desc: t('vipAudioDesc') },
    { icon: '✨', title: t('vipAiTitle'), desc: t('vipAiDesc') },
    { icon: '⚡', title: t('vipBatchTitle'), desc: t('vipBatchDesc') },
  ]

  return (
    <>
      <div className="hero-tag fade" style={{ ['--i' as any]: 0 }}>
        <span /> {t('brandSub')}
      </div>
      <h1 className="fade" style={{ ['--i' as any]: 1 }}>
        {t('heroTitlePrefix')} <em key={plat.id}>{plat.name}</em> {t('heroTitleSuffix')}
      </h1>
      <p className="sub fade" style={{ ['--i' as any]: 2 }}>
        {t('heroSub')}
      </p>

      {/* Daily Quota & VIP Status Bar */}
      <div
        className="fade"
        style={{
          ['--i' as any]: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          maxWidth: 680,
          margin: '0 auto 14px',
          padding: '10px 14px',
          borderRadius: 16,
          background:
            tier === 'premium'
              ? 'linear-gradient(135deg, rgba(250, 204, 21, 0.16), rgba(15, 23, 42, 0.9))'
              : 'rgba(15, 23, 42, 0.78)',
          border:
            tier === 'premium'
              ? '1px solid rgba(250, 204, 21, 0.42)'
              : '1px solid rgba(255, 255, 255, 0.09)',
          fontSize: 12.5,
        }}
      >
        {tier === 'premium' ? (
          <span style={{ color: '#fbbf24', fontWeight: 800 }}>👑 {t('vipActive')}</span>
        ) : (
          <>
            <span style={{ color: '#cbd5e1', fontWeight: 600 }}>
              ⚡ {t('todayDownloads')}{' '}
              <strong style={{ color: remaining > 0 ? '#4ade80' : '#f87171' }}>
                {remaining} / {totalLimit} {t('left')}
              </strong>
              {quota.bonus > 0 && (
                <span style={{ color: '#38bdf8', marginLeft: 6 }}>({t('bonusActive')})</span>
              )}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {!quota.bonusClaimed && (
                <button
                  type="button"
                  onClick={() => setShowLimitModal(true)}
                  style={{
                    border: '1px solid rgba(34, 197, 94, 0.35)',
                    background: 'rgba(34, 197, 94, 0.14)',
                    color: '#4ade80',
                    padding: '5px 10px',
                    borderRadius: 10,
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t('freeBonusBtn')}
                </button>
              )}

              <button
                type="button"
                onClick={() => openVipFor('Unlimited VIP Access')}
                style={{
                  border: '1px solid rgba(250, 204, 21, 0.5)',
                  background: 'linear-gradient(135deg, #facc15, #f59e0b)',
                  color: '#090d16',
                  padding: '5px 11px',
                  borderRadius: 10,
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(250, 204, 21, 0.28)',
                }}
              >
                {t('unlockVip')}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Platform Selector Grid */}
      <div className="plats fade" style={{ ['--i' as any]: 3 }}>
        {PLATFORMS.map((p) => (
          <button key={p.id} type="button" className={p.id === plat.id ? 'on' : ''} onClick={() => pick(p)}>
            <i>{p.icon}</i>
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
            {dl.busy ? <span className="spin" /> : t('download')}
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 800, color: '#facc15', letterSpacing: '0.04em' }}>
              <span>👑 {t('vipShowcaseTitle')}</span>
            </div>
            <button
              type="button"
              onClick={() => openVipFor('VIP Pro Studio')}
              style={{
                background: 'rgba(250, 204, 21, 0.18)',
                border: '1px solid rgba(250, 204, 21, 0.45)',
                color: '#fde047',
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {t('unlockVip')}
            </button>
          </div>

          <div className="vip-feature-grid">
            {vipShowcase.map((item) => (
              <button
                key={item.title}
                type="button"
                className="vip-feat-item"
                onClick={() => openVipFor(item.title)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 18 }}>{item.icon}</span>
                  <span
                    style={{
                      fontSize: 9.5,
                      fontWeight: 800,
                      padding: '2px 7px',
                      borderRadius: 999,
                      background: 'rgba(250, 204, 21, 0.18)',
                      color: '#facc15',
                    }}
                  >
                    🔒 {t('vipBadge')}
                  </span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 2 }}>{item.title}</div>
                <div style={{ fontSize: 11, color: '#94a3b8', lineHeight: 1.4 }}>{item.desc}</div>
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
