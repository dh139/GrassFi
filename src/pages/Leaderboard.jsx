import { useState } from 'react'
import { useWallet } from '@/hooks/useWallet.js'
import { useLeaderboard } from '@/hooks/useLeaderboard.js'
import GrassMap from '@/components/GrassMap.jsx'

function getRankStyle(rank) {
  if (rank === 1) return { color: 'var(--gold)',       bg: 'var(--gold-dim)',   border: '#d4af3744', label: '1st' }
  if (rank === 2) return { color: '#c0c0c0',           bg: '#c0c0c022',         border: '#c0c0c044', label: '2nd' }
  if (rank === 3) return { color: '#cd7f32',           bg: '#cd7f3222',         border: '#cd7f3244', label: '3rd' }
  return           { color: 'var(--text-muted)',       bg: 'var(--bg-overlay)', border: 'transparent', label: '#' + rank }
}

function getMultiplierColor(m) {
  if (m >= 3.0) return 'var(--gold)'
  if (m >= 2.0) return 'var(--green-core)'
  if (m >= 1.5) return 'var(--amber)'
  return 'var(--text-muted)'
}

function formatAddress(addr) {
  if (!addr) return '--'
  return addr.slice(0, 8) + '...' + addr.slice(-6)
}

function timeAgo(date) {
  if (!date) return ''
  const diff  = Date.now() - new Date(date).getTime()
  const secs  = Math.floor(diff / 1000)
  const mins  = Math.floor(diff / 60000)
  if (secs  < 10)  return 'just now'
  if (secs  < 60)  return secs  + 's ago'
  if (mins  < 60)  return mins  + 'm ago'
  return Math.floor(mins / 60) + 'h ago'
}

// ── Live feed panel ───────────────────────────────────────────
function LiveFeed({ events, onlineCount }) {
  if (events.length === 0 && onlineCount === 0) return null

  return (
    <div style={{
      background: 'var(--bg-surface)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
      marginBottom: 'var(--space-6)',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: 'var(--space-3) var(--space-4)',
        borderBottom: '1px solid var(--border-subtle)',
        background: 'var(--bg-raised)',
      }}>
        <div className="row gap-2">
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: 'var(--green-core)',
            animation: 'pulse-green 2s infinite',
          }} />
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.75rem',
            color: 'var(--green-core)', letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}>
            {'Live Activity'}
          </span>
        </div>
        {onlineCount > 0 && (
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
            color: 'var(--text-muted)',
          }}>
            {onlineCount + ' viewing'}
          </span>
        )}
      </div>

      {/* Events */}
      {events.length === 0 ? (
        <div style={{
          padding: 'var(--space-4)',
          fontFamily: 'var(--font-mono)', fontSize: '0.78rem',
          color: 'var(--text-muted)', textAlign: 'center',
        }}>
          {'Waiting for grass proofs...'}
        </div>
      ) : (
        <div style={{ maxHeight: 180, overflowY: 'auto' }}>
          {events.map((event, i) => (
            <div key={event.id + i} style={{
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'center',
              padding: 'var(--space-2) var(--space-4)',
              borderBottom: '1px solid var(--border-subtle)',
              animation: i === 0 ? 'fadeIn 0.4s ease' : 'none',
              background: i === 0 ? '#0d1a1066' : 'transparent',
            }}>
              <div className="row gap-2">
                <div style={{
                  width: 6, height: 6, borderRadius: '50%',
                  background: 'var(--green-core)', flexShrink: 0,
                  opacity: i === 0 ? 1 : 0.4,
                }} />
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: '0.78rem',
                  color: i === 0 ? 'var(--text-primary)' : 'var(--text-muted)',
                }}>
                  {event.displayName}
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {'touched grass'}
                </span>
              </div>
              <div className="row gap-3">
                {event.yieldEarned > 0 && (
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
                    color: 'var(--green-core)',
                  }}>
                    {'+' + Number(event.yieldEarned).toFixed(4) + ' STRK'}
                  </span>
                )}
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: '0.68rem',
                  color: 'var(--text-muted)',
                }}>
                  {timeAgo(event.timestamp)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Podium ────────────────────────────────────────────────────
function Podium({ leaders }) {
  const top3 = leaders.slice(0, 3)
  if (top3.length === 0) return null

  const order   = [top3[1], top3[0], top3[2]].filter(Boolean)
  const heights = [80, 120, 60]

  return (
    <div style={{
      display: 'flex', alignItems: 'flex-end',
      justifyContent: 'center', gap: 'var(--space-3)',
      padding: 'var(--space-6) 0 0',
      marginBottom: 'var(--space-8)',
    }}>
      {order.map((leader, i) => {
        const rs      = getRankStyle(leader.rank)
        const isFirst = leader.rank === 1
        const h       = isFirst ? heights[1] : leader.rank === 2 ? heights[0] : heights[2]

        return (
          <div key={leader.id} style={{
            flex: 1, maxWidth: 200,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', gap: 'var(--space-2)',
          }}>
            <div style={{ textAlign: 'center', marginBottom: 'var(--space-2)' }}>
              <div style={{
                fontFamily: 'var(--font-display)', fontWeight: 700,
                fontSize: isFirst ? '1rem' : '0.85rem',
                color: 'var(--text-primary)', marginBottom: 2,
              }}>
                {leader.stark_name || formatAddress(leader.wallet_address)}
              </div>
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.75rem',
                color: getMultiplierColor(leader.multiplier),
              }}>
                {leader.current_streak + 'd streak'}
              </div>
            </div>

            <div style={{
              width: '100%', height: h,
              background: rs.bg, border: '1px solid ' + rs.border,
              borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
              display: 'flex', alignItems: 'center',
              justifyContent: 'center', flexDirection: 'column', gap: 4,
              boxShadow: isFirst ? '0 0 24px var(--gold-dim)' : 'none',
            }}>
              <div style={{
                fontFamily: 'var(--font-display)', fontWeight: 800,
                fontSize: isFirst ? '2rem' : '1.4rem',
                color: rs.color, lineHeight: 1,
              }}>
                {rs.label}
              </div>
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
                color: rs.color, opacity: 0.8,
              }}>
                {leader.multiplier.toFixed(1) + 'x'}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
function ConnectPrompt() {
  return (
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 'var(--space-3)',
      padding: 'var(--space-4)',
      background: 'var(--bg-raised)',
      border: '1px solid var(--border-mid)',
      borderRadius: 'var(--radius-lg)',
      marginBottom: 'var(--space-6)',
    }}>
      <div>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 700,
          fontSize: '0.95rem',
          color: 'var(--text-primary)',
          marginBottom: 2,
        }}>
          {'Want to appear on this leaderboard?'}
        </div>
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
        }}>
          {'Connect your wallet, stake STRK, and touch grass daily to build your streak.'}
        </div>
      </div>
      <a href="/" className="btn btn--primary btn--sm">
        {'Get Started'}
      </a>
    </div>
  )
}
// ── Leader row ────────────────────────────────────────────────
function LeaderRow({ leader, isMe }) {
  const rs = getRankStyle(leader.rank)

  return (
    <div style={{
      display: 'flex', alignItems: 'center',
      gap: 'var(--space-4)',
      padding: 'var(--space-3) var(--space-4)',
      background: isMe ? '#0d2416' : 'var(--bg-surface)',
      border: '1px solid ' + (isMe ? 'var(--green-dim)' : 'var(--border-subtle)'),
      borderRadius: 'var(--radius-md)',
      transition: 'all var(--transition-fast)',
    }}
    onMouseEnter={e => {
      if (!isMe) e.currentTarget.style.background = 'var(--bg-raised)'
    }}
    onMouseLeave={e => {
      if (!isMe) e.currentTarget.style.background = 'var(--bg-surface)'
    }}
    >
      {/* Rank */}
      <div style={{
        minWidth: 40, textAlign: 'center',
        fontFamily: 'var(--font-display)', fontWeight: 800,
        fontSize: leader.rank <= 3 ? '1rem' : '0.85rem',
        color: rs.color,
      }}>
        {rs.label}
      </div>

      {/* Avatar */}
      <div style={{
        width: 36, height: 36, borderRadius: 'var(--radius-md)', flexShrink: 0,
        background: rs.bg, border: '1px solid ' + rs.border,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--font-mono)', fontWeight: 700,
        fontSize: '0.75rem', color: rs.color,
      }}>
        {((leader.stark_name || leader.wallet_address || '?')[0] || '?').toUpperCase()}
      </div>

      {/* Name */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: '0.85rem',
          color: isMe ? 'var(--green-core)' : 'var(--text-primary)',
          fontWeight: isMe ? 700 : 400,
          display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
        }}>
          {leader.stark_name || formatAddress(leader.wallet_address)}
          {isMe && (
            <span className="badge badge--green" style={{ fontSize: '0.6rem' }}>{'you'}</span>
          )}
        </div>
        <div style={{
          fontSize: '0.72rem', color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
        }}>
          {'Best: ' + leader.longest_streak + 'd'}
        </div>
      </div>

      {/* Streak */}
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{
          fontFamily: 'var(--font-display)', fontWeight: 700,
          fontSize: '1rem', color: getMultiplierColor(leader.multiplier),
        }}>
          {leader.current_streak + 'd'}
        </div>
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
          color: getMultiplierColor(leader.multiplier), opacity: 0.8,
        }}>
          {leader.multiplier.toFixed(1) + 'x'}
        </div>
      </div>

      {/* Yield */}
      <div style={{
        textAlign: 'right', flexShrink: 0, minWidth: 80,
      }} className="hide-mobile">
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: '0.82rem',
          color: 'var(--text-secondary)',
        }}>
          {Number(leader.total_yield_earned).toFixed(4)}
        </div>
        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
          {'STRK earned'}
        </div>
      </div>
    </div>
  )
}

// ── Stats bar ─────────────────────────────────────────────────
function StatsBar({ leaders }) {
  const total    = leaders.length
  const avgStreak = total > 0
    ? Math.round(leaders.reduce((s, l) => s + l.current_streak, 0) / total)
    : 0
  const topStreak = leaders[0] ? leaders[0].current_streak : 0
  const totalYield = leaders.reduce((s, l) => s + Number(l.total_yield_earned), 0)

  const items = [
    { label: 'Active Streakers', value: total.toString(),          color: 'var(--green-core)' },
    { label: 'Top Streak',       value: topStreak + 'd',           color: 'var(--gold)' },
    { label: 'Avg Streak',       value: avgStreak + 'd',           color: 'var(--amber)' },
    { label: 'Total STRK Paid',  value: totalYield.toFixed(2),     color: 'var(--green-core)' },
  ]

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
      gap: 'var(--space-4)',
      marginBottom: 'var(--space-8)',
    }}>
      {items.map(item => (
        <div key={item.label} className="card" style={{ textAlign: 'center', padding: 'var(--space-4)' }}>
          <div style={{
            fontFamily: 'var(--font-display)', fontWeight: 800,
            fontSize: '1.5rem', color: item.color,
            lineHeight: 1, marginBottom: 'var(--space-1)',
          }}>
            {item.value}
          </div>
          <div className="stat-label">{item.label}</div>
        </div>
      ))}
    </div>
  )
}

// ── Last updated indicator ────────────────────────────────────
function LastUpdated({ date }) {
  if (!date) return null
  return (
    <span style={{
      fontFamily: 'var(--font-mono)', fontSize: '0.68rem',
      color: 'var(--text-muted)',
    }}>
      {'Updated ' + timeAgo(date)}
    </span>
  )
}

// ── Main Leaderboard page ─────────────────────────────────────
export default function Leaderboard() {
  const { address,isConnected  } = useWallet()
  
  const {
    leaders, heatmapPoints, userRank,
    loading, error, refresh,
    liveEvents, lastUpdated, onlineCount,
  } = useLeaderboard()

  const [tab, setTab] = useState('board')

  return (
    <main className="page">
      <div className="container" style={{ padding: 'var(--space-8) var(--space-6)' }}>

        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'flex-start', flexWrap: 'wrap',
          gap: 'var(--space-4)', marginBottom: 'var(--space-6)',
        }}>
          <div>
            <div className="stat-label" style={{ marginBottom: 'var(--space-1)' }}>{'Global'}</div>
            <h2>{'Leaderboard'}</h2>
            <p style={{ marginTop: 'var(--space-2)', maxWidth: 400 }}>
              {'Top streak holders worldwide. Rankings update in real time.'}
            </p>
          </div>

          <div className="row gap-3" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
            {userRank && (
              <div style={{
                padding: 'var(--space-2) var(--space-4)',
                background: 'var(--bg-raised)',
                border: '1px solid var(--green-dim)',
                borderRadius: 'var(--radius-full)',
                fontFamily: 'var(--font-mono)', fontSize: '0.82rem',
                color: 'var(--green-core)',
              }}>
                {'Your rank: #' + userRank}
              </div>
            )}
            <LastUpdated date={lastUpdated} />
            <button
              className="btn btn--ghost btn--sm"
              onClick={refresh}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>
 {/* Show connect prompt only if not logged in */}
        {!isConnected && <ConnectPrompt />}

        {/* Live feed */}
        <LiveFeed events={liveEvents} onlineCount={onlineCount} />

        {/* Tab switcher */}
        <div className="row gap-2" style={{ marginBottom: 'var(--space-6)' }}>
          {[
            { id: 'board', label: 'Rankings' },
            { id: 'map',   label: 'Heatmap'  },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                padding: 'var(--space-2) var(--space-5)',
                background: tab === t.id ? 'var(--green-glow)' : 'var(--bg-raised)',
                border: '1px solid ' + (tab === t.id ? 'var(--green-dim)' : 'var(--border-mid)'),
                borderRadius: 'var(--radius-full)',
                fontFamily: 'var(--font-mono)', fontSize: '0.82rem',
                color: tab === t.id ? 'var(--green-core)' : 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Rankings tab */}
        {tab === 'board' && (
          <>
            {error && (
              <div className="toast toast--error" style={{ marginBottom: 'var(--space-4)' }}>
                <span>{'!'}</span><span>{error}</span>
              </div>
            )}

            {loading && leaders.length === 0 && (
              <div className="stack gap-2">
                {[0,1,2,3,4].map(i => (
                  <div key={i} className="row gap-4" style={{
                    padding: 'var(--space-3) var(--space-4)',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                  }}>
                    <div className="skeleton" style={{ width: 40, height: 20 }} />
                    <div className="skeleton" style={{ width: 36, height: 36, borderRadius: 'var(--radius-md)' }} />
                    <div className="stack gap-1" style={{ flex: 1 }}>
                      <div className="skeleton" style={{ height: 14, width: '40%' }} />
                      <div className="skeleton" style={{ height: 10, width: '25%' }} />
                    </div>
                    <div className="skeleton" style={{ width: 48, height: 20 }} />
                  </div>
                ))}
              </div>
            )}

            {!loading && leaders.length === 0 && !error && (
              <div style={{
                textAlign: 'center', padding: 'var(--space-16)',
                color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
              }}>
                <div style={{ fontSize: '2rem', marginBottom: 'var(--space-4)' }}>{'G'}</div>
                <div>{'No streaks yet. Be the first to touch grass!'}</div>
              </div>
            )}

            {leaders.length > 0 && (
              <>
                <StatsBar leaders={leaders} />
                <Podium leaders={leaders} />

                <div style={{ marginBottom: 'var(--space-3)' }}>
                  <div className="row gap-4" style={{
                    padding: '0 var(--space-4)',
                    marginBottom: 'var(--space-2)',
                  }}>
                    <div style={{ minWidth: 40, fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      {'Rank'}
                    </div>
                    <div style={{ width: 36 }} />
                    <div style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      {'Player'}
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      {'Streak'}
                    </div>
                    <div className="hide-mobile" style={{ minWidth: 80, fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', textAlign: 'right' }}>
                      {'Earned'}
                    </div>
                  </div>

                  <div className="stack gap-2">
                    {leaders.map(leader => (
                      <LeaderRow
                        key={leader.id}
                        leader={leader}
                        isMe={
                          address != null &&
                          leader.wallet_address != null &&
                          leader.wallet_address.toLowerCase() === address.toLowerCase()
                        }
                      />
                    ))}
                  </div>
                </div>

                <div style={{
                  textAlign: 'center', marginTop: 'var(--space-4)',
                  fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
                  color: 'var(--text-muted)',
                }}>
                  {'Showing top ' + leaders.length + ' streakers \u00B7 Updates in real time'}
                </div>
              </>
            )}
          </>
        )}

        {/* Heatmap tab */}
        {tab === 'map' && (
          <div className="stack gap-4">
            <div style={{
              padding: 'var(--space-3) var(--space-4)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              fontFamily: 'var(--font-mono)', fontSize: '0.78rem',
              color: 'var(--text-muted)',
              display: 'flex', justifyContent: 'space-between',
              flexWrap: 'wrap', gap: 'var(--space-3)',
            }}>
              <span>{'Every dot is a real grass proof submitted from that location.'}</span>
              <span style={{ color: 'var(--green-core)' }}>
                {heatmapPoints.length.toLocaleString() + ' total proofs'}
              </span>
            </div>

            <GrassMap
              points={heatmapPoints}
              liveEvents={liveEvents}
              height="520px"
            />

            <div style={{
              display: 'flex', gap: 'var(--space-6)', flexWrap: 'wrap',
              padding: 'var(--space-4)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
            }}>
              {[
                { color: 'rgba(13,46,22,0.9)',   label: 'Low density' },
                { color: 'rgba(45,107,58,0.9)',  label: 'Medium density' },
                { color: 'rgba(61,220,110,0.9)', label: 'High density' },
                { color: 'rgba(111,239,170,1)',  label: 'Hotspot' },
              ].map(item => (
                <div key={item.label} className="row gap-2">
                  <div style={{
                    width: 14, height: 14, borderRadius: '50%',
                    background: item.color, flexShrink: 0,
                  }} />
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
                    color: 'var(--text-muted)',
                  }}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </main>
  )
}