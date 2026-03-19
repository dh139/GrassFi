import { Link } from 'react-router-dom'
import { useStreak } from '@/hooks/useStreak.js'

// ── Colour config per multiplier tier ────────────────────────
function getTierConfig(multiplier) {
  if (multiplier >= 3.0) return {
    color:      'var(--gold)',
    bg:         'var(--gold-dim)',
    border:     '#d4af3744',
    glow:       '#d4af3722',
    label:      'Diamond',
    badgeCls:   'badge--gold',
  }
  if (multiplier >= 2.0) return {
    color:      'var(--green-core)',
    bg:         'var(--green-glow)',
    border:     'var(--green-dim)',
    glow:       '#3ddc6e11',
    label:      'Gold',
    badgeCls:   'badge--green',
  }
  if (multiplier >= 1.5) return {
    color:      'var(--amber)',
    bg:         'var(--amber-dim)',
    border:     '#f5a62344',
    glow:       '#f5a62311',
    label:      'Silver',
    badgeCls:   'badge--amber',
  }
  return {
    color:      'var(--text-muted)',
    bg:         'var(--bg-overlay)',
    border:     'var(--border-mid)',
    glow:       'transparent',
    label:      'Base',
    badgeCls:   'badge--green',
  }
}

// ── Flame icons as text chars ─────────────────────────────────
function StreakFlames({ count }) {
  const filled = Math.min(count, 7)
  return (
    <div className="row gap-1">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} style={{
          width: 6, height: 6,
          borderRadius: '50%',
          background: i < filled ? 'var(--green-core)' : 'var(--border-subtle)',
          boxShadow: i < filled ? '0 0 4px var(--green-glow)' : 'none',
          transition: 'all var(--transition-base)',
        }} />
      ))}
    </div>
  )
}

/**
 * StreakBadge — full streak display card.
 *
 * Props:
 *   compact  — boolean, shows mini inline version (for Navbar)
 *   showLink — boolean, show "Submit proof" link
 */
export default function StreakBadge({ compact = false, showLink = true }) {
  const {
    currentStreak,
    longestStreak,
    multiplier,
    provedToday,
    streakAtRisk,
    multiplierLabel,
    daysToNextTier,
    nextMultiplier,
    loading,
  } = useStreak()

  const tier = getTierConfig(multiplier)

  // ── Compact version (used in Navbar) ─────────────────────────
  if (compact) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        background: 'var(--bg-raised)',
        border: '1px solid ' + (streakAtRisk ? '#f5a62344' : tier.border),
        borderRadius: 'var(--radius-full)',
        padding: '4px 10px 4px 6px',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.78rem',
        position: 'relative',
      }}>
        {/* Dot indicator */}
        <div style={{
          width: 8, height: 8,
          borderRadius: '50%',
          background: provedToday
            ? 'var(--green-core)'
            : streakAtRisk
            ? 'var(--amber)'
            : 'var(--text-muted)',
          boxShadow: provedToday ? '0 0 6px var(--green-glow)' : 'none',
          animation: provedToday ? 'pulse-green 2s infinite' : 'none',
          flexShrink: 0,
        }} />

        <span style={{ color: 'var(--text-muted)' }}>{'streak'}</span>

        {loading ? (
          <span style={{ color: 'var(--text-muted)' }}>{'--'}</span>
        ) : (
          <span style={{ color: tier.color, fontWeight: 700 }}>
            {currentStreak}{'d'}
          </span>
        )}

        {multiplier > 1 && !loading && (
          <span style={{
            color: tier.color,
            fontSize: '0.7rem',
            opacity: 0.8,
          }}>
            {multiplier.toFixed(1)}{'x'}
          </span>
        )}
      </div>
    )
  }

  // ── Full badge card ───────────────────────────────────────────
  return (
    <div style={{
      background: 'var(--bg-surface)',
      border: '1px solid ' + tier.border,
      borderRadius: 'var(--radius-xl)',
      padding: 'var(--space-6)',
      position: 'relative',
      overflow: 'hidden',
      boxShadow: currentStreak > 0
        ? '0 0 24px ' + tier.glow
        : 'none',
    }}>
      {/* Top accent bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        height: 3,
        background: 'linear-gradient(90deg, transparent, ' + tier.color + ', transparent)',
        opacity: currentStreak > 0 ? 0.8 : 0.2,
      }} />

      {/* Header row */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 'var(--space-5)',
      }}>
        <div>
          <div className="stat-label" style={{ marginBottom: 'var(--space-1)' }}>
            {'Current Streak'}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-1)' }}>
            <span style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2.5rem, 6vw, 4rem)',
              fontWeight: 800,
              color: tier.color,
              lineHeight: 1,
              transition: 'color var(--transition-base)',
            }}>
              {loading ? '--' : currentStreak}
            </span>
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '1rem',
              color: 'var(--text-muted)',
              marginBottom: 4,
            }}>
              {'days'}
            </span>
          </div>
        </div>

        {/* Multiplier badge */}
        <div style={{
          textAlign: 'center',
          padding: 'var(--space-3)',
          background: tier.bg,
          border: '1px solid ' + tier.border,
          borderRadius: 'var(--radius-lg)',
          minWidth: 72,
        }}>
          <div style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: '1.6rem',
            color: tier.color,
            lineHeight: 1,
          }}>
            {loading ? '--' : multiplier.toFixed(1) + 'x'}
          </div>
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.65rem',
            color: tier.color,
            opacity: 0.8,
            marginTop: 2,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
          }}>
            {multiplierLabel}
          </div>
        </div>
      </div>

      {/* Week dots */}
      <div style={{ marginBottom: 'var(--space-4)' }}>
        <div className="stat-label" style={{ marginBottom: 'var(--space-2)' }}>
          {'Last 7 days'}
        </div>
        <StreakFlames count={Math.min(currentStreak, 7)} />
      </div>

      {/* Status banner */}
      {provedToday ? (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-2)',
          padding: 'var(--space-2) var(--space-3)',
          background: '#0d2416',
          border: '1px solid var(--green-dim)',
          borderRadius: 'var(--radius-md)',
          marginBottom: 'var(--space-4)',
        }}>
          <div style={{
            width: 8, height: 8,
            borderRadius: '50%',
            background: 'var(--green-core)',
            animation: 'pulse-green 2s infinite',
            flexShrink: 0,
          }} />
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.78rem',
            color: 'var(--green-core)',
          }}>
            {'Grass touched today — streak safe'}
          </span>
        </div>
      ) : streakAtRisk ? (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-2)',
          padding: 'var(--space-2) var(--space-3)',
          background: 'var(--amber-dim)',
          border: '1px solid #f5a62344',
          borderRadius: 'var(--radius-md)',
          marginBottom: 'var(--space-4)',
        }}>
          <span style={{ color: 'var(--amber)', fontSize: '0.8rem' }}>{'!'}</span>
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.78rem',
            color: 'var(--amber)',
          }}>
            {'Streak at risk — submit proof before midnight UTC'}
          </span>
        </div>
      ) : currentStreak === 0 ? (
        <div style={{
          padding: 'var(--space-2) var(--space-3)',
          background: 'var(--bg-raised)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          marginBottom: 'var(--space-4)',
        }}>
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
          }}>
            {'No streak yet — submit your first proof to start'}
          </span>
        </div>
      ) : null}

      {/* Next tier progress */}
      {nextMultiplier && currentStreak > 0 && (
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: 'var(--space-2)',
          }}>
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.72rem',
              color: 'var(--text-muted)',
            }}>
              {daysToNextTier + ' days to ' + nextMultiplier.toFixed(1) + 'x'}
            </span>
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.72rem',
              color: tier.color,
            }}>
              {nextMultiplier.toFixed(1) + 'x'}
            </span>
          </div>
          <div style={{
            height: 5,
            background: 'var(--bg-overlay)',
            borderRadius: 'var(--radius-full)',
            overflow: 'hidden',
          }}>
            <div style={{
              height: '100%',
              width: getProgressToNextTier(currentStreak) + '%',
              background: 'linear-gradient(90deg, ' + tier.color + '88, ' + tier.color + ')',
              borderRadius: 'var(--radius-full)',
              transition: 'width 0.8s ease',
            }} />
          </div>
        </div>
      )}

      {/* Footer row */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 'var(--space-3)',
      }}>
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
        }}>
          {'Best: '}
          <span style={{ color: 'var(--text-secondary)' }}>
            {longestStreak}{'d'}
          </span>
        </div>

        {showLink && !provedToday && (
          <Link to="/proof" className="btn btn--primary btn--sm">
            {'Touch Grass'}
          </Link>
        )}
        {showLink && provedToday && (
          <Link to="/proof" className="btn btn--ghost btn--sm">
            {'View Proof'}
          </Link>
        )}
      </div>
    </div>
  )
}

// ── Helper: % progress to next multiplier tier ────────────────
function getProgressToNextTier(streak) {
  if (streak < 3)  return (streak / 3)  * 100
  if (streak < 7)  return ((streak - 3) / 4)  * 100
  if (streak < 30) return ((streak - 7) / 23) * 100
  return 100
}