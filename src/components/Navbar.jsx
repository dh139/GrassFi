import { useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useWallet } from '@/hooks/useWallet.js'
import ConnectButton from '@/components/ConnectButton.jsx'
import { useStreak } from '@/hooks/useStreak.js'

const NAV_LINKS = [
  { to: '/dashboard',   label: 'Dashboard',  icon: '◈' },
  { to: '/stake',       label: 'Stake',       icon: '⬆' },
  { to: '/proof',       label: 'Proof',       icon: '◉' },
  { to: '/leaderboard', label: 'Leaderboard', icon: '★' },
  { to: '/gang',        label: 'Grass Gang',  icon: '⚡' },
]

const NAV_STYLES = `
  @keyframes nav-glow {
    0%, 100% { opacity: 0.6; }
    50%       { opacity: 1; }
  }
  @keyframes nav-slide-down {
    from { opacity: 0; transform: translateY(-10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes mobile-drawer {
    from { opacity: 0; transform: translateY(-8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes indicator-slide {
    from { transform: scaleX(0); }
    to   { transform: scaleX(1); }
  }

  .nav-link-item {
    position: relative;
    padding: 6px 14px;
    border-radius: 8px;
    font-family: var(--font-mono);
    font-size: 0.8rem;
    letter-spacing: 0.02em;
    cursor: pointer;
    text-decoration: none;
    display: flex;
    align-items: center;
    gap: 5px;
    transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    white-space: nowrap;
  }
  .nav-link-item::after {
    content: '';
    position: absolute;
    bottom: -1px;
    left: 50%;
    transform: translateX(-50%) scaleX(0);
    width: 60%;
    height: 1px;
    background: #3ddc6e;
    transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    transform-origin: center;
  }
  .nav-link-item:hover::after,
  .nav-link-item.active::after {
    transform: translateX(-50%) scaleX(1);
  }
  .nav-link-item:hover {
    color: #e8f5ec !important;
    background: rgba(61, 220, 110, 0.08) !important;
  }
  .nav-link-item.active {
    color: #3ddc6e !important;
    background: rgba(61, 220, 110, 0.12) !important;
    border: 1px solid rgba(61, 220, 110, 0.25) !important;
  }

  .nav-logo-icon {
    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .nav-logo-icon:hover {
    transform: rotate(15deg) scale(1.1);
    box-shadow: 0 0 16px rgba(61,220,110,0.4);
  }

  .mobile-nav-item {
    padding: 12px 16px;
    border-radius: 10px;
    font-family: var(--font-mono);
    font-size: 0.88rem;
    cursor: pointer;
    text-decoration: none;
    display: flex;
    align-items: center;
    gap: 10px;
    transition: all 0.2s ease;
    border: 1px solid transparent;
  }
  .mobile-nav-item:hover {
    background: rgba(61,220,110,0.08) !important;
    border-color: rgba(61,220,110,0.2) !important;
    color: #3ddc6e !important;
  }
  .mobile-nav-item.active {
    background: rgba(61,220,110,0.12) !important;
    border-color: rgba(61,220,110,0.3) !important;
    color: #3ddc6e !important;
  }

  @media (max-width: 768px) {
    #mobile-menu-btn { display: flex !important; }
    .hide-mobile { display: none !important; }
  }
`

// ── Scroll progress indicator ─────────────────────────────────
function ScrollProgress() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      const doc    = document.documentElement
      const top    = doc.scrollTop
      const height = doc.scrollHeight - doc.clientHeight
      setProgress(height > 0 ? (top / height) * 100 : 0)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div style={{
      position: 'absolute',
      bottom: 0, left: 0,
      height: 1,
      width: progress + '%',
      background: 'linear-gradient(90deg, #3ddc6e, #6fefaa)',
      transition: 'width 0.1s linear',
      boxShadow: '0 0 8px #3ddc6e88',
      zIndex: 1,
    }} />
  )
}

// ── Streak pill ───────────────────────────────────────────────
function StreakPill() {
  const { currentStreak, multiplier, provedToday, streakAtRisk, loading } = useStreak()

  const color = multiplier >= 3.0 ? '#d4af37'
    : multiplier >= 2.0 ? '#3ddc6e'
    : multiplier >= 1.5 ? '#f5a623'
    : '#4a6b52'

  const bgColor = multiplier >= 3.0 ? 'rgba(212,175,55,0.1)'
    : multiplier >= 2.0 ? 'rgba(61,220,110,0.1)'
    : multiplier >= 1.5 ? 'rgba(245,166,35,0.1)'
    : 'rgba(255,255,255,0.04)'

  const borderColor = streakAtRisk
    ? 'rgba(245,166,35,0.35)'
    : multiplier > 1
    ? color + '44'
    : 'rgba(255,255,255,0.08)'

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      background: bgColor,
      border: '1px solid ' + borderColor,
      borderRadius: 999,
      padding: '5px 12px 5px 8px',
      fontFamily: 'var(--font-mono)',
      fontSize: '0.76rem',
      transition: 'all 0.3s ease',
      cursor: 'default',
    }}>
      {/* Status dot */}
      <div style={{
        width: 7, height: 7,
        borderRadius: '50%',
        background: provedToday ? '#3ddc6e'
          : streakAtRisk ? '#f5a623'
          : '#2d3d2e',
        boxShadow: provedToday
          ? '0 0 8px #3ddc6e, 0 0 16px #3ddc6e55'
          : streakAtRisk
          ? '0 0 6px #f5a623'
          : 'none',
        animation: provedToday ? 'nav-glow 2s infinite' : 'none',
        flexShrink: 0,
        transition: 'all 0.3s ease',
      }} />

      {/* Streak count */}
      <span style={{ color: '#4a6b52' }}>{'streak'}</span>
      <span style={{ color: color, fontWeight: 700, transition: 'color 0.3s ease' }}>
        {loading ? '--' : currentStreak + 'd'}
      </span>

      {/* Multiplier badge */}
      {multiplier > 1 && !loading && (
        <span style={{
          color: color,
          fontSize: '0.68rem',
          opacity: 0.85,
          padding: '1px 6px',
          background: color + '18',
          border: '1px solid ' + color + '33',
          borderRadius: 999,
          transition: 'all 0.3s ease',
        }}>
          {multiplier.toFixed(1) + 'x'}
        </span>
      )}

      {/* At risk warning */}
      {streakAtRisk && (
        <span style={{
          fontSize: '0.65rem',
          color: '#f5a623',
          animation: 'nav-glow 1.5s infinite',
        }}>
          {'!'}
        </span>
      )}
    </div>
  )
}

// ── Main Navbar ───────────────────────────────────────────────
export default function Navbar() {
  const { pathname }                      = useLocation()
  const { isConnected, displayName, walletMeta } = useWallet()
  const [menuOpen, setMenuOpen]           = useState(false)
  const [scrolled, setScrolled]           = useState(false)

  // Detect scroll to change navbar appearance
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close mobile menu on route change
  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  return (
    <>
      <style>{NAV_STYLES}</style>

      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0,
        height: 'var(--nav-height)',
        background: scrolled
          ? 'rgba(4, 9, 5, 0.95)'
          : 'rgba(7, 15, 9, 0.7)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: scrolled
          ? '1px solid rgba(61, 220, 110, 0.12)'
          : '1px solid rgba(255,255,255,0.04)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        boxShadow: scrolled ? '0 4px 24px rgba(0,0,0,0.4)' : 'none',
      }}>

        {/* Scroll progress bar */}
        <ScrollProgress />

        <div className="container row" style={{ justifyContent: 'space-between', width: '100%' }}>

          {/* ── Logo ─────────────────────────────────────────── */}
          <Link to="/" style={{ textDecoration: 'none', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div className="nav-logo-icon" style={{
                width: 30, height: 30,
                borderRadius: 8,
                background: 'linear-gradient(135deg, #122016, #0d2416)',
                border: '1px solid #2d6b3a55',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1rem',
                boxShadow: '0 0 12px rgba(61,220,110,0.15)',
              }}>
                🌿
              </div>
              <div>
                <span style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: '1.1rem',
                  color: '#3ddc6e',
                  letterSpacing: '-0.03em',
                  lineHeight: 1,
                }}>
                  GrassFi
                </span>
                <div style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.52rem',
                  color: '#2d6b3a',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  lineHeight: 1,
                  marginTop: 1,
                }}>
                  STARKNET
                </div>
              </div>
            </div>
          </Link>

          {/* ── Desktop nav links ─────────────────────────────── */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }} className="hide-mobile">
            {NAV_LINKS.map(({ to, label, icon }) => {
              const active = pathname === to
              return (
                <Link
                  key={to}
                  to={to}
                  className={'nav-link-item' + (active ? ' active' : '')}
                  style={{
                    color: active ? '#3ddc6e' : '#4a6b52',
                    border: active
                      ? '1px solid rgba(61,220,110,0.25)'
                      : '1px solid transparent',
                  }}
                >
                  <span style={{ fontSize: '0.65rem', opacity: active ? 1 : 0.6 }}>{icon}</span>
                  {label}
                </Link>
              )
            })}
          </div>

          {/* ── Right side ────────────────────────────────────── */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Streak pill */}
            {isConnected && (
              <div className="hide-mobile">
                <StreakPill />
              </div>
            )}

            {/* Divider */}
            {isConnected && (
              <div className="hide-mobile" style={{
                width: 1, height: 24,
                background: 'rgba(255,255,255,0.06)',
              }} />
            )}

            {/* Connect button */}
            <div className="hide-mobile">
              <ConnectButton size="sm" />
            </div>

            {/* Mobile menu button */}
            <button
              id="mobile-menu-btn"
              onClick={() => setMenuOpen(o => !o)}
              aria-label="Toggle menu"
              style={{
                display: 'none',
                width: 36, height: 36,
                background: menuOpen ? 'rgba(61,220,110,0.12)' : 'rgba(255,255,255,0.04)',
                border: '1px solid ' + (menuOpen ? 'rgba(61,220,110,0.3)' : 'rgba(255,255,255,0.08)'),
                borderRadius: 8,
                cursor: 'pointer',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                gap: 4,
                padding: 8,
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{
                width: '100%', height: 1.5,
                background: menuOpen ? '#3ddc6e' : '#4a6b52',
                borderRadius: 999,
                transition: 'all 0.3s ease',
                transform: menuOpen ? 'rotate(45deg) translateY(4px)' : 'none',
              }} />
              <div style={{
                width: '70%', height: 1.5,
                background: menuOpen ? '#3ddc6e' : '#4a6b52',
                borderRadius: 999,
                transition: 'all 0.3s ease',
                opacity: menuOpen ? 0 : 1,
                alignSelf: 'flex-start',
              }} />
              <div style={{
                width: '100%', height: 1.5,
                background: menuOpen ? '#3ddc6e' : '#4a6b52',
                borderRadius: 999,
                transition: 'all 0.3s ease',
                transform: menuOpen ? 'rotate(-45deg) translateY(-4px)' : 'none',
              }} />
            </button>
          </div>
        </div>
      </nav>

      {/* ── Mobile drawer ────────────────────────────────────── */}
      {menuOpen && (
        <div style={{
          position: 'fixed',
          top: 'var(--nav-height)', left: 0, right: 0,
          background: 'rgba(4, 9, 5, 0.97)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          borderBottom: '1px solid rgba(61,220,110,0.12)',
          zIndex: 99,
          padding: '12px 16px 20px',
          animation: 'mobile-drawer 0.25s cubic-bezier(0.16,1,0.3,1)',
        }}>
          {/* Nav links */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
            {NAV_LINKS.map(({ to, label, icon }) => {
              const active = pathname === to
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMenuOpen(false)}
                  className={'mobile-nav-item' + (active ? ' active' : '')}
                  style={{
                    color: active ? '#3ddc6e' : '#8aab92',
                    background: active ? 'rgba(61,220,110,0.1)' : 'transparent',
                    borderColor: active ? 'rgba(61,220,110,0.25)' : 'transparent',
                  }}
                >
                  <span style={{
                    width: 28, height: 28,
                    borderRadius: 6,
                    background: active ? 'rgba(61,220,110,0.15)' : 'rgba(255,255,255,0.04)',
                    border: '1px solid ' + (active ? 'rgba(61,220,110,0.3)' : 'rgba(255,255,255,0.06)'),
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.75rem',
                    color: active ? '#3ddc6e' : '#4a6b52',
                    flexShrink: 0,
                  }}>
                    {icon}
                  </span>
                  {label}
                  {active && (
                    <span style={{
                      marginLeft: 'auto',
                      width: 6, height: 6,
                      borderRadius: '50%',
                      background: '#3ddc6e',
                      boxShadow: '0 0 8px #3ddc6e',
                    }} />
                  )}
                </Link>
              )
            })}
          </div>

          {/* Divider */}
          <div style={{
            height: 1,
            background: 'linear-gradient(90deg, transparent, rgba(61,220,110,0.15), transparent)',
            marginBottom: 12,
          }} />

          {/* Streak in mobile */}
          {isConnected && (
            <div style={{ marginBottom: 10, paddingLeft: 4 }}>
              <StreakPill />
            </div>
          )}

          {/* Connect button */}
          <ConnectButton size="md" />
        </div>
      )}
    </>
  )
}