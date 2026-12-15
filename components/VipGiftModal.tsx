'use client'
import { useEffect, useState } from 'react'

type VipGiftModalProps = {
  isPremium: boolean
  userKey: string // email or user id
}

export default function VipGiftModal({ isPremium, userKey }: VipGiftModalProps) {
  const [visible, setVisible] = useState(false)
  const [opened, setOpened] = useState(false)

  useEffect(() => {
    if (!isPremium || !userKey) return

    const storageKey = `heshan_vip_gift_seen_${userKey.toLowerCase()}`
    try {
      const alreadySeen = localStorage.getItem(storageKey)
      if (!alreadySeen) {
        setVisible(true)
        // තත්පර 1.4කින් ඉබේම තෑගි පෙට්ටිය ඇරෙන්න සලස්වමු (තට්ටු කළත් ඇරෙනවා)
        const autoOpen = setTimeout(() => {
          setOpened(true)
        }, 1400)
        return () => clearTimeout(autoOpen)
      }
    } catch {}
  }, [isPremium, userKey])

  const handleClose = () => {
    if (userKey) {
      try {
        localStorage.setItem(`heshan_vip_gift_seen_${userKey.toLowerCase()}`, 'true')
      } catch {}
    }
    setVisible(false)
  }

  if (!visible) return null

  const confettiPieces = Array.from({ length: 28 }, (_, i) => ({
    id: i,
    angle: (i / 28) * 360,
    dist: 95 + (i % 4) * 38,
    color: ['#facc15', '#fb7185', '#38bdf8', '#4ade80', '#f59e0b', '#e879f9'][i % 6],
    size: 6 + (i % 4) * 2,
    delay: (i % 5) * 0.04,
  }))

  return (
    <>
      <style>{`
        @keyframes giftBackdropIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes giftBoxWobble {
          0%, 100% { transform: scale(1) rotate(0deg); }
          15% { transform: scale(1.06) rotate(-5deg); }
          30% { transform: scale(1.08) rotate(5deg); }
          45% { transform: scale(1.06) rotate(-4deg); }
          60% { transform: scale(1.08) rotate(4deg); }
          75% { transform: scale(1.03) rotate(-2deg); }
        }
        @keyframes giftLidFly {
          0% { transform: translateY(0) rotate(0deg) scale(1); opacity: 1; }
          60% { transform: translateY(-75px) rotate(-18deg) scale(1.12); opacity: 1; }
          100% { transform: translateY(-110px) rotate(-24deg) scale(0.95); opacity: 0; }
        }
        @keyframes crownRise {
          0% { opacity: 0; transform: translateY(35px) scale(0.3) rotate(-15deg); }
          65% { opacity: 1; transform: translateY(-12px) scale(1.15) rotate(6deg); }
          100% { opacity: 1; transform: translateY(0px) scale(1) rotate(0deg); }
        }
        @keyframes confettiBurst {
          0% {
            opacity: 1;
            transform: translate(-50%, -50%) translate(0px, 0px) scale(0.4) rotate(0deg);
          }
          80% {
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) translate(var(--tx), var(--ty)) scale(1.1) rotate(320deg);
          }
        }
        @keyframes sunRaysSpin {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
        @keyframes textPopUp {
          0% { opacity: 0; transform: translateY(18px) scale(0.92); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .gift-wobble {
          animation: giftBoxWobble 1.2s ease-in-out infinite;
        }
        .gift-lid-open {
          animation: giftLidFly 0.75s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .vip-crown-pop {
          animation: crownRise 0.85s cubic-bezier(0.22, 1.35, 0.36, 1) forwards;
        }
        .vip-text-reveal {
          opacity: 0;
          animation: textPopUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.25s forwards;
        }
      `}</style>

      <div
        onClick={() => {
          if (!opened) setOpened(true)
        }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 10000,
          background: 'radial-gradient(circle at center, rgba(25, 20, 10, 0.92), rgba(3, 5, 12, 0.97))',
          backdropFilter: 'blur(14px)',
          display: 'grid',
          placeItems: 'center',
          padding: 20,
          animation: 'giftBackdropIn 0.35s ease forwards',
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: 380,
            borderRadius: 28,
            padding: '32px 22px 26px',
            textAlign: 'center',
            background: 'linear-gradient(180deg, rgba(30, 27, 24, 0.95), rgba(11, 15, 28, 0.98))',
            border: '1.5px solid rgba(250, 204, 21, 0.55)',
            boxShadow: '0 25px 80px rgba(250, 204, 21, 0.28), 0 0 0 1px rgba(255,255,255,0.06) inset',
            overflow: 'hidden',
          }}
        >
          {/* Rotating Golden Light Rays behind Gift */}
          {opened && (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: '34%',
                left: '50%',
                width: 340,
                height: 340,
                background:
                  'repeating-conic-gradient(from 0deg, rgba(250, 204, 21, 0.16) 0deg 15deg, transparent 15deg 30deg)',
                borderRadius: '50%',
                pointerEvents: 'none',
                animation: 'sunRaysSpin 14s linear infinite',
              }}
            />
          )}

          {/* Confetti Explosion */}
          {opened && (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: '36%',
                left: '50%',
                width: 0,
                height: 0,
                pointerEvents: 'none',
              }}
            >
              {confettiPieces.map((c) => {
                const rad = (c.angle * Math.PI) / 180
                const tx = Math.cos(rad) * c.dist
                const ty = Math.sin(rad) * c.dist
                return (
                  <span
                    key={c.id}
                    style={
                      {
                        position: 'absolute',
                        width: c.size,
                        height: c.size * 0.65,
                        borderRadius: 3,
                        background: c.color,
                        boxShadow: `0 0 8px ${c.color}`,
                        ['--tx' as any]: `${tx.toFixed(1)}px`,
                        ['--ty' as any]: `${ty.toFixed(1)}px`,
                        animation: `confettiBurst 1.35s cubic-bezier(0.16, 1, 0.3, 1) ${c.delay}s forwards`,
                      } as React.CSSProperties
                    }
                  />
                )
              })}
            </div>
          )}

          {/* 3D Animated Gift Box Stage */}
          <div
            onClick={() => setOpened(true)}
            style={{
              position: 'relative',
              height: 140,
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              marginBottom: 10,
            }}
          >
            {/* Revealed Golden VIP Crown */}
            {opened && (
              <div
                className="vip-crown-pop"
                style={{
                  position: 'relative',
                  zIndex: 3,
                  width: 84,
                  height: 84,
                  borderRadius: 24,
                  background: 'linear-gradient(135deg, #fde047, #f59e0b)',
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: '0 12px 35px rgba(250, 204, 21, 0.65)',
                  border: '2px solid #fffbeb',
                }}
              >
                <span style={{ fontSize: 44, filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.25))' }}>👑</span>
              </div>
            )}

            {/* Gift Box Body + Lid */}
            <div
              className={!opened ? 'gift-wobble' : ''}
              style={{
                position: opened ? 'absolute' : 'relative',
                bottom: opened ? 4 : 'auto',
                transform: opened ? 'scale(0.55) translateY(28px)' : 'scale(1)',
                opacity: opened ? 0.25 : 1,
                transition: 'all 0.5s ease',
              }}
            >
              {/* Gift Lid */}
              <div
                className={opened ? 'gift-lid-open' : ''}
                style={{
                  width: 112,
                  height: 26,
                  borderRadius: 8,
                  background: 'linear-gradient(135deg, #ef4444, #b91c1c)',
                  border: '1.5px solid #facc15',
                  position: 'relative',
                  zIndex: 2,
                  boxShadow: '0 6px 16px rgba(0,0,0,0.5)',
                  display: 'flex',
                  justifyContent: 'center',
                }}
              >
                {/* Ribbon Bow */}
                <div
                  style={{
                    position: 'absolute',
                    top: -16,
                    fontSize: 22,
                    filter: 'drop-shadow(0 2px 6px rgba(250,204,21,0.8))',
                  }}
                >
                  🎀
                </div>
                <div style={{ width: 18, height: '100%', background: 'linear-gradient(180deg, #fde047, #eab308)' }} />
              </div>

              {/* Gift Base Box */}
              <div
                style={{
                  width: 100,
                  height: 76,
                  margin: '0 auto',
                  borderRadius: '0 0 14px 14px',
                  background: 'linear-gradient(180deg, #dc2626, #7f1d1d)',
                  border: '1.5px solid rgba(250, 204, 21, 0.7)',
                  borderTop: 'none',
                  position: 'relative',
                  display: 'flex',
                  justifyContent: 'center',
                  boxShadow: '0 14px 30px rgba(239, 68, 68, 0.45)',
                }}
              >
                <div style={{ width: 18, height: '100%', background: 'linear-gradient(180deg, #facc15, #ca8a04)' }} />
              </div>
            </div>
          </div>

          {/* Text Content */}
          {!opened ? (
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#facc15', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
                🎁 Special VIP Gift Arrived!
              </div>
              <h3 style={{ fontSize: 20, fontWeight: 800, color: '#fff', marginBottom: 6 }}>
                Tap to Open Your Gift ✨
              </h3>
              <p style={{ fontSize: 12.5, color: '#94a3b8' }}>
                HESHAN OFC Admin has unlocked a special surprise for you...
              </p>
            </div>
          ) : (
            <div className="vip-text-reveal" style={{ position: 'relative', zIndex: 4 }}>
              <div
                style={{
                  display: 'inline-block',
                  padding: '4px 12px',
                  borderRadius: 999,
                  background: 'rgba(250, 204, 21, 0.2)',
                  border: '1px solid rgba(250, 204, 21, 0.5)',
                  color: '#fde047',
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  marginBottom: 8,
                }}
              >
                CONGRATULATIONS! 🎉
              </div>

              <h2 style={{ fontSize: 23, fontWeight: 800, color: '#fff', lineHeight: 1.25, marginBottom: 8 }}>
                VIP Premium <span style={{ color: '#facc15' }}>Unlocked!</span>
              </h2>

              <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.6, marginBottom: 16 }}>
                Welcome to the VIP Club! Enjoy <strong>Unlimited 4K Downloads</strong>, <strong>320kbps Audio</strong>, <strong>HESHAN AI Studio</strong>, and <strong>Zero Ads</strong>.
              </p>

              <button
                type="button"
                onClick={handleClose}
                className="btn"
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #facc15, #f59e0b)',
                  color: '#090d16',
                  fontWeight: 800,
                  fontSize: 14,
                  boxShadow: '0 8px 25px rgba(250, 204, 21, 0.45)',
                }}
              >
                Awesome! Start Exploring 🚀
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
