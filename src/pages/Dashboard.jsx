import { Link } from 'react-router-dom'
import { useWallet } from '@/hooks/useWallet.js'
import { useStreak } from '@/hooks/useStreak.js'
import { useProof } from '@/hooks/useProof.js'

const MOCK_YIELD = {
  staked:      0,
  baseApy:     8.4,
  effectiveApy: 8.4,
  earned:      0,
}

const QUICK_ACTIONS = [
  {
    to: '/proof', label: 'Submit Proof',
    description: 'Touch grass and earn your daily multiplier',
    accent: 'var(--green-core)', bg: 'var(--green-glow)',
    border: 'var(--green-dim)', icon: 'P',
  },
  {
    to: '/stake', label: 'Stake STRK',
    description: 'Deposit or withdraw from the yield vault',
    accent: 'var(--amber)', bg: 'var(--amber-dim)',
    border: '#f5a62344', icon: 'S',
  },
  {
    to: '/gang', label: 'Grass Gang',
    description: 'Bet on your friends hitting their streak',
    accent: 'var(--gold)', bg: 'var(--gold-dim)',
    border: '#d4af3744', icon: 'G',
  },
  {
    to: '/leaderboard', label: 'Leaderboard',
    description: 'See the top streak holders worldwide',
    accent: 'var(--text-secondary)', bg: 'var(--bg-overlay)',
    border: 'var(--border-mid)', icon: 'L',
  },
]

// ── Helpers ────────────────────────────────────────────────────
function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins  < 1)   return 'just now'
  if (mins  < 60)  return mins  + 'm ago'
  if (hours < 24)  return hours + 'h ago'
  return days + 'd ago'
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric',
  })
}

// ── Sub-components ─────────────────────────────────────────────

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        height: 2, background: accent || 'var(--green-core)',
      }} />
      <div className="stat-label" style={{ marginBottom: 'var(--space-2)' }}>{label}</div>
      <div className="stat-value" style={{ color: accent || 'var(--text-primary)' }}>
        {value}
      </div>
      {sub && (
        <div style={{
          marginTop: 'var(--space-1)', fontSize: '0.75rem',
          color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
        }}>
          {sub}
        </div>
      )}
    </div>
  )
}

function StreakBar({ current, multiplier }) {
  const milestones = [
    { days: 3,  label: '3d',  mult: '1.5x', color: 'var(--amber)' },
    { days: 7,  label: '7d',  mult: '2.0x', color: 'var(--green-core)' },
    { days: 30, label: '30d', mult: '3.0x', color: 'var(--gold)' },
  ]
  const maxDays  = 30
  const progress = Math.min((current / maxDays) * 100, 100)

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
        <div>
          <div className="stat-label">{'Streak Progress'}</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
            {current}
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginLeft: 4 }}>{'/ 30 days'}</span>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="stat-label">{'Current Multiplier'}</div>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 800, marginTop: 2,
            color: multiplier >= 3.0 ? 'var(--gold)'
                 : multiplier >= 2.0 ? 'var(--green-core)'
                 : multiplier >= 1.5 ? 'var(--amber)'
                 : 'var(--text-muted)',
          }}>
            {multiplier.toFixed(1)}{'x'}
          </div>
        </div>
      </div>

      <div style={{ position: 'relative', marginBottom: 'var(--space-3)' }}>
        <div style={{ height: 8, background: 'var(--bg-overlay)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
          <div style={{
            height: '100%', width: progress + '%',
            background: 'linear-gradient(90deg, var(--green-dim), var(--green-core))',
            borderRadius: 'var(--radius-full)', transition: 'width 0.6s ease',
            boxShadow: progress > 0 ? '0 0 8px var(--green-glow)' : 'none',
          }} />
        </div>
        {milestones.map(m => (
          <div key={m.days} style={{
            position: 'absolute', top: -2,
            left: ((m.days / maxDays) * 100) + '%',
            transform: 'translateX(-50%)',
          }}>
            <div style={{
              width: 12, height: 12, borderRadius: '50%',
              background: current >= m.days ? m.color : 'var(--bg-overlay)',
              border: '2px solid ' + (current >= m.days ? m.color : 'var(--border-mid)'),
              boxShadow: current >= m.days ? '0 0 6px ' + m.color + '44' : 'none',
            }} />
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        {milestones.map(m => (
          <div key={m.days} style={{ textAlign: 'center', opacity: current >= m.days ? 1 : 0.4 }}>
            <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: current >= m.days ? m.color : 'var(--text-muted)', fontWeight: 700 }}>
              {m.mult}
            </div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{m.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ProofStatusCard({ lastProofDate }) {
  const today       = new Date().toISOString().split('T')[0]
  const provedToday = lastProofDate === today

  return (
    <div className="card" style={{
      border: '1px solid ' + (provedToday ? 'var(--green-dim)' : 'var(--border-subtle)'),
      background: provedToday ? '#0d2416' : 'var(--bg-surface)',
      position: 'relative',
    }}>
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 2,
        background: provedToday ? 'var(--green-core)' : 'var(--red-warn)',
      }} />
      <div className="row gap-3" style={{ alignItems: 'flex-start' }}>
        <div style={{
          width: 44, height: 44, borderRadius: 'var(--radius-md)', flexShrink: 0,
          background: provedToday ? 'var(--green-glow)' : 'var(--red-dim)',
          border: '1px solid ' + (provedToday ? 'var(--green-dim)' : '#ff4d4d44'),
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-display)', fontWeight: 800,
          color: provedToday ? 'var(--green-core)' : 'var(--red-warn)',
        }}>
          {provedToday ? 'ok' : '!'}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)', marginBottom: 'var(--space-1)' }}>
            {provedToday ? 'Grass touched today!' : 'No proof yet today'}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {provedToday
              ? 'Your streak is safe. Come back tomorrow.'
              : 'Submit your proof before midnight UTC to keep your streak.'}
          </div>
        </div>
      </div>
      {!provedToday && (
        <Link to="/proof" className="btn btn--primary" style={{ width: '100%', marginTop: 'var(--space-4)', justifyContent: 'center' }}>
          {'Submit Proof Now'}
        </Link>
      )}
    </div>
  )
}

function RecentActivity({ proofHistory, loading, error }) {
  if (loading) {
    return (
      <div className="card">
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', marginBottom: 'var(--space-4)', color: 'var(--text-primary)' }}>
          {'Recent Activity'}
        </div>
        <div className="stack gap-2">
          {[0, 1, 2].map(i => (
            <div key={i} className="row gap-3" style={{ padding: 'var(--space-3)', background: 'var(--bg-raised)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              <div className="skeleton" style={{ width: 36, height: 36, borderRadius: 'var(--radius-md)', flexShrink: 0 }} />
              <div className="stack gap-1" style={{ flex: 1 }}>
                <div className="skeleton" style={{ height: 12, width: '60%' }} />
                <div className="skeleton" style={{ height: 10, width: '40%' }} />
              </div>
              <div className="skeleton" style={{ height: 12, width: 48 }} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', marginBottom: 'var(--space-4)', color: 'var(--text-primary)' }}>
          {'Recent Activity'}
        </div>
        <div className="toast toast--error">
          <span>{'!'}</span>
          <span>{error}</span>
        </div>
      </div>
    )
  }

  if (proofHistory.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', marginBottom: 'var(--space-6)', color: 'var(--text-primary)' }}>
          {'Recent Activity'}
        </div>
        <div style={{ padding: 'var(--space-6) 0' }}>
          <div style={{
            width: 56, height: 56, borderRadius: 'var(--radius-lg)',
            background: 'var(--bg-raised)', border: '1px solid var(--border-subtle)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto var(--space-3)',
            fontFamily: 'var(--font-display)', fontWeight: 800,
            color: 'var(--text-muted)', fontSize: '1.2rem',
          }}>
            {'G'}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {'No proofs yet. Submit your first proof!'}
          </div>
          <Link to="/proof" className="btn btn--primary btn--sm" style={{ marginTop: 'var(--space-4)', display: 'inline-flex' }}>
            {'Touch Grass'}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', marginBottom: 'var(--space-4)',
      }}>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>
          {'Recent Activity'}
        </div>
        <span className="badge badge--green">{proofHistory.length + ' proofs'}</span>
      </div>

      <div className="stack gap-2">
        {proofHistory.slice(0, 8).map(proof => (
          <div key={proof.id} className="row gap-3" style={{
            padding: 'var(--space-3)',
            background: 'var(--bg-raised)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid ' + (proof.ai_validated ? 'var(--border-subtle)' : '#ff4d4d22'),
            alignItems: 'center',
          }}>
            {/* Photo thumbnail */}
            {proof.photo_url ? (
              <img
                src={proof.photo_url}
                alt="Proof"
                style={{
                  width: 40, height: 40, borderRadius: 'var(--radius-sm)',
                  objectFit: 'cover', flexShrink: 0,
                  border: '1px solid var(--border-subtle)',
                }}
              />
            ) : (
              <div style={{
                width: 40, height: 40, borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-overlay)', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.7rem', color: 'var(--text-muted)',
              }}>
                {'?'}
              </div>
            )}

            {/* Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.82rem',
                color: proof.ai_validated ? 'var(--text-primary)' : 'var(--text-muted)',
                marginBottom: 2,
              }}>
                {proof.ai_validated ? 'Grass verified' : 'Not verified'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {formatDate(proof.submitted_at)}
                {proof.lat && (
                  <span style={{ marginLeft: 6, opacity: 0.6 }}>
                    {proof.lat.toFixed(2) + ', ' + proof.lng.toFixed(2)}
                  </span>
                )}
              </div>
            </div>

            {/* Right side */}
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
                color: proof.ai_validated ? 'var(--green-core)' : 'var(--red-warn)',
                marginBottom: 2,
              }}>
                {proof.ai_validated
                  ? (proof.yield_earned > 0 ? '+' + Number(proof.yield_earned).toFixed(4) + ' STRK' : 'valid')
                  : 'rejected'}
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {timeAgo(proof.submitted_at)}
              </div>
            </div>
          </div>
        ))}
      </div>

      {proofHistory.length > 8 && (
        <div style={{
          textAlign: 'center', marginTop: 'var(--space-3)',
          fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
        }}>
          {'+' + (proofHistory.length - 8) + ' older proofs'}
        </div>
      )}
    </div>
  )
}

function NotConnected() {
  return (
    <div className="center" style={{
      minHeight: 'calc(100dvh - var(--nav-height))',
      flexDirection: 'column', gap: 'var(--space-6)',
      textAlign: 'center', padding: 'var(--space-8)',
    }}>
      <div style={{
        width: 80, height: 80, borderRadius: 'var(--radius-xl)',
        background: 'var(--bg-surface)', border: '1px solid var(--border-mid)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem',
      }}>
        {'G'}
      </div>
      <div>
        <h2 style={{ marginBottom: 'var(--space-2)' }}>{'Connect your wallet'}</h2>
        <p style={{ maxWidth: 340, margin: '0 auto' }}>
          {'You need a Starknet wallet to access your dashboard.'}
        </p>
      </div>
      <Link to="/" className="btn btn--primary btn--lg">{'Go to Home'}</Link>
    </div>
  )
}

// ── Main Dashboard ─────────────────────────────────────────────
export default function Dashboard() {
  const { isConnected, displayName } = useWallet()
  const {
    currentStreak, longestStreak, multiplier,
    lastProofDate, loading: streakLoading,
  } = useStreak()
  const {
    proofHistory, historyLoading, historyError, todaysProof,
  } = useProof()

  if (!isConnected) return <NotConnected />

  const yieldData = MOCK_YIELD

  const streak = {
    current:       currentStreak,
    longest:       longestStreak,
    multiplier:    multiplier,
    lastProofDate: todaysProof
      ? new Date().toISOString().split('T')[0]
      : lastProofDate,
  }

  const effectiveApy = (yieldData.baseApy * streak.multiplier).toFixed(1)

  const positionItems = [
    {
      label: 'Staked STRK',
      value: yieldData.staked === 0 ? '--' : yieldData.staked.toLocaleString(),
      sub:   'STRK',
      accent: 'var(--amber)',
    },
    {
      label: 'Effective APY',
      value: effectiveApy + '%',
      sub:   yieldData.baseApy + '% base x ' + streak.multiplier.toFixed(1),
      accent: 'var(--green-core)',
    },
    {
      label: 'Total Earned',
      value: yieldData.earned === 0 ? '--' : yieldData.earned.toFixed(4),
      sub:   'STRK',
      accent: 'var(--gold)',
    },
    {
      label: 'Current Streak',
      value: streakLoading ? '--' : streak.current === 0 ? '--' : streak.current + 'd',
      sub:   'Best: ' + streak.longest + 'd',
      accent: 'var(--green-core)',
    },
  ]

  return (
    <main className="page">
      <div className="container" style={{ padding: 'var(--space-8) var(--space-6)' }}>

        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'flex-start', flexWrap: 'wrap',
          gap: 'var(--space-4)', marginBottom: 'var(--space-8)',
        }}>
          <div>
            <div className="stat-label" style={{ marginBottom: 'var(--space-1)' }}>{'Welcome back'}</div>
            <h2 style={{ marginBottom: 'var(--space-2)' }}>{displayName || 'Anon'}</h2>
            <div className="row gap-2">
              <span className="badge badge--green">{'Active'}</span>
              {streak.multiplier >= 3.0 && (
                <span className="badge badge--gold">{'Governance'}</span>
              )}
            </div>
          </div>
          <Link to="/proof" className="btn btn--primary">{'+ Submit Proof'}</Link>
        </div>

        {/* Stats row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 'var(--space-4)', marginBottom: 'var(--space-4)',
        }}>
          {positionItems.map(item => (
            <StatCard
              key={item.label}
              label={item.label}
              value={item.value}
              sub={item.sub}
              accent={item.accent}
            />
          ))}
        </div>

        {/* Middle row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 'var(--space-4)', marginBottom: 'var(--space-4)',
        }}>
          <StreakBar current={streak.current} multiplier={streak.multiplier} />
          <ProofStatusCard lastProofDate={streak.lastProofDate} />
        </div>

        {/* Bottom row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 'var(--space-4)',
        }}>
          {/* Quick actions */}
          <div className="card">
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', marginBottom: 'var(--space-4)', color: 'var(--text-primary)' }}>
              {'Quick Actions'}
            </div>
            <div className="stack gap-2">
              {QUICK_ACTIONS.map(action => (
                <Link key={action.to} to={action.to} style={{ textDecoration: 'none' }}>
                  <div className="row gap-3" style={{
                    padding: 'var(--space-3)', background: 'var(--bg-raised)',
                    borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)',
                    cursor: 'pointer', transition: 'all var(--transition-fast)',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = action.border
                    e.currentTarget.style.background  = action.bg
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = 'var(--border-subtle)'
                    e.currentTarget.style.background  = 'var(--bg-raised)'
                  }}
                  >
                    <div style={{
                      width: 36, height: 36, borderRadius: 'var(--radius-sm)',
                      background: action.bg, border: '1px solid ' + action.border,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: action.accent, fontFamily: 'var(--font-display)',
                      fontWeight: 800, fontSize: '0.8rem', flexShrink: 0,
                    }}>
                      {action.icon}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                        {action.label}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {action.description}
                      </div>
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{'>'}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Real activity feed */}
          <RecentActivity
            proofHistory={proofHistory}
            loading={historyLoading}
            error={historyError}
          />
        </div>

        {/* Empty state */}
        {yieldData.staked === 0 && (
          <div style={{
            marginTop: 'var(--space-6)', padding: 'var(--space-6)',
            background: 'var(--bg-surface)', border: '1px dashed var(--border-mid)',
            borderRadius: 'var(--radius-lg)', textAlign: 'center',
          }}>
            <p style={{ marginBottom: 'var(--space-4)', color: 'var(--text-muted)' }}>
              {'You have not staked any STRK yet. Stake to start earning yield.'}
            </p>
            <Link to="/stake" className="btn btn--primary">{'Stake STRK now'}</Link>
          </div>
        )}

      </div>
    </main>
  )
}