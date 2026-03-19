import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useWallet } from '@/hooks/useWallet.js'
import { gangStakesTable, usersTable } from '@/lib/supabase.js'

// ── Helpers ────────────────────────────────────────────────────
function formatAddress(addr) {
  if (!addr) return '--'
  return addr.slice(0, 8) + '...' + addr.slice(-6)
}

function timeAgo(dateStr) {
  const diff  = Date.now() - new Date(dateStr).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins  < 1)  return 'just now'
  if (mins  < 60) return mins  + 'm ago'
  if (hours < 24) return hours + 'h ago'
  return days + 'd ago'
}

function formatStrk(n) {
  return Number(n).toFixed(4) + ' STRK'
}

// ── Sub-components ─────────────────────────────────────────────

function SectionHeader({ label, title, sub }) {
  return (
    <div style={{ marginBottom: 'var(--space-6)' }}>
      <div className="badge badge--green" style={{ marginBottom: 'var(--space-3)' }}>
        {label}
      </div>
      <h3 style={{ marginBottom: 'var(--space-2)' }}>{title}</h3>
      {sub && <p style={{ maxWidth: 480 }}>{sub}</p>}
    </div>
  )
}

function StakeCard({ stake, currentUserId, onResolve, resolving }) {
  const isStaker = stake.staker_id === currentUserId
  const isTarget = stake.target_id === currentUserId

  const statusColor = stake.resolved
    ? stake.staker_won ? 'var(--green-core)' : 'var(--red-warn)'
    : 'var(--amber)'

  const statusLabel = stake.resolved
    ? stake.staker_won ? 'Staker won' : 'Target won'
    : 'Active'

  return (
    <div className="card" style={{
      border: '1px solid ' + (isStaker || isTarget ? 'var(--green-dim)' : 'var(--border-subtle)'),
      position: 'relative',
    }}>
      {/* Status bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 2,
        background: statusColor,
      }} />

      {/* Header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        alignItems: 'flex-start', marginBottom: 'var(--space-4)',
        flexWrap: 'wrap', gap: 'var(--space-2)',
      }}>
        <div>
          <div style={{
            fontFamily: 'var(--font-display)', fontWeight: 700,
            fontSize: '1rem', color: 'var(--text-primary)',
            marginBottom: 4,
          }}>
            {formatStrk(stake.amount_strk)}
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: '0.75rem',
              color: 'var(--text-muted)', marginLeft: 8,
            }}>
              {'bet'}
            </span>
          </div>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.75rem',
            color: 'var(--text-muted)',
          }}>
            {timeAgo(stake.created_at)}
          </div>
        </div>
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
          color: statusColor,
          background: statusColor + '22',
          border: '1px solid ' + statusColor + '44',
          borderRadius: 'var(--radius-full)',
          padding: '2px 10px',
        }}>
          {statusLabel}
        </span>
      </div>

      {/* Players */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr auto 1fr',
        gap: 'var(--space-3)', alignItems: 'center',
        marginBottom: 'var(--space-4)',
      }}>
        {/* Staker */}
        <div style={{
          padding: 'var(--space-3)',
          background: 'var(--bg-raised)',
          border: '1px solid ' + (isStaker ? 'var(--green-dim)' : 'var(--border-subtle)'),
          borderRadius: 'var(--radius-md)',
        }}>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.65rem',
            color: 'var(--text-muted)', marginBottom: 4,
            textTransform: 'uppercase', letterSpacing: '0.06em',
          }}>
            {'Staker'}
          </div>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.8rem',
            color: isStaker ? 'var(--green-core)' : 'var(--text-primary)',
          }}>
            {stake.staker?.stark_name || formatAddress(stake.staker?.wallet_address)}
            {isStaker && (
              <span className="badge badge--green" style={{ fontSize: '0.55rem', marginLeft: 4 }}>
                {'you'}
              </span>
            )}
          </div>
        </div>

        {/* VS */}
        <div style={{
          fontFamily: 'var(--font-display)', fontWeight: 800,
          fontSize: '0.8rem', color: 'var(--text-muted)',
        }}>
          {'VS'}
        </div>

        {/* Target */}
        <div style={{
          padding: 'var(--space-3)',
          background: 'var(--bg-raised)',
          border: '1px solid ' + (isTarget ? 'var(--green-dim)' : 'var(--border-subtle)'),
          borderRadius: 'var(--radius-md)',
        }}>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.65rem',
            color: 'var(--text-muted)', marginBottom: 4,
            textTransform: 'uppercase', letterSpacing: '0.06em',
          }}>
            {'Target'}
          </div>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.8rem',
            color: isTarget ? 'var(--green-core)' : 'var(--text-primary)',
          }}>
            {stake.target?.stark_name || formatAddress(stake.target?.wallet_address)}
            {isTarget && (
              <span className="badge badge--green" style={{ fontSize: '0.55rem', marginLeft: 4 }}>
                {'you'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Goal */}
      <div style={{
        padding: 'var(--space-3)',
        background: 'var(--bg-overlay)',
        borderRadius: 'var(--radius-md)',
        marginBottom: stake.resolved ? 0 : 'var(--space-3)',
        display: 'flex', justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          {'Target must hit'}
        </span>
        <span style={{
          fontFamily: 'var(--font-display)', fontWeight: 700,
          color: 'var(--amber)',
        }}>
          {stake.target_streak_days + ' day streak'}
        </span>
      </div>

      {/* Resolve button */}
      {!stake.resolved && isStaker && (
        <button
          className="btn btn--outline btn--sm"
          style={{ width: '100%', justifyContent: 'center', marginTop: 'var(--space-3)' }}
          onClick={() => onResolve(stake.id)}
          disabled={resolving === stake.id}
        >
          {resolving === stake.id ? (
            <div className="row gap-2">
              <div className="spinner" style={{ width: 14, height: 14 }} />
              <span>{'Resolving...'}</span>
            </div>
          ) : 'Check and Resolve'}
        </button>
      )}
    </div>
  )
}

function PlaceStakeForm({ onSubmit, loading, error }) {
  const [targetAddress, setTargetAddress] = useState('')
  const [streakDays,    setStreakDays]    = useState('')
  const [amount,        setAmount]        = useState('')
  const [localError,    setLocalError]    = useState(null)

  const handleSubmit = () => {
    setLocalError(null)
    if (!targetAddress.trim()) {
      setLocalError('Enter the target wallet address.')
      return
    }
    if (!streakDays || parseInt(streakDays) < 1) {
      setLocalError('Enter a valid streak target (min 1 day).')
      return
    }
    if (!amount || parseFloat(amount) <= 0) {
      setLocalError('Enter a valid STRK amount.')
      return
    }
    onSubmit({
      targetAddress: targetAddress.trim(),
      streakDays:    parseInt(streakDays),
      amount:        parseFloat(amount),
    })
  }

  const displayError = localError || error

  return (
    <div className="card">
      <div style={{
        fontFamily: 'var(--font-display)', fontWeight: 700,
        fontSize: '1rem', marginBottom: 'var(--space-5)',
        color: 'var(--text-primary)',
      }}>
        {'Place a Bet'}
      </div>

      <div className="stack gap-4">
        {/* Target address */}
        <div>
          <label style={{
            display: 'block', fontFamily: 'var(--font-mono)',
            fontSize: '0.75rem', color: 'var(--text-muted)',
            textTransform: 'uppercase', letterSpacing: '0.06em',
            marginBottom: 'var(--space-2)',
          }}>
            {'Target Wallet Address'}
          </label>
          <input
            className="input"
            type="text"
            placeholder="0x..."
            value={targetAddress}
            onChange={e => setTargetAddress(e.target.value)}
          />
          <div style={{
            marginTop: 'var(--space-1)', fontSize: '0.72rem',
            color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
          }}>
            {'Paste the Starknet address of the person you are betting on'}
          </div>
        </div>

        {/* Streak target */}
        <div>
          <label style={{
            display: 'block', fontFamily: 'var(--font-mono)',
            fontSize: '0.75rem', color: 'var(--text-muted)',
            textTransform: 'uppercase', letterSpacing: '0.06em',
            marginBottom: 'var(--space-2)',
          }}>
            {'Streak Target (days)'}
          </label>
          <div style={{ position: 'relative' }}>
            <input
              className="input"
              type="number"
              placeholder="7"
              min="1"
              max="365"
              value={streakDays}
              onChange={e => setStreakDays(e.target.value)}
              style={{ paddingRight: 56 }}
            />
            <span style={{
              position: 'absolute', right: 'var(--space-4)',
              top: '50%', transform: 'translateY(-50%)',
              fontFamily: 'var(--font-mono)', fontSize: '0.78rem',
              color: 'var(--text-muted)', pointerEvents: 'none',
            }}>
              {'days'}
            </span>
          </div>
          <div style={{
            marginTop: 'var(--space-2)',
            display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap',
          }}>
            {[3, 7, 14, 30].map(d => (
              <button
                key={d}
                onClick={() => setStreakDays(d.toString())}
                style={{
                  padding: '2px 10px',
                  background: streakDays === d.toString() ? 'var(--green-glow)' : 'var(--bg-raised)',
                  border: '1px solid ' + (streakDays === d.toString() ? 'var(--green-dim)' : 'var(--border-mid)'),
                  borderRadius: 'var(--radius-full)',
                  fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
                  color: streakDays === d.toString() ? 'var(--green-core)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                }}
              >
                {d + 'd'}
              </button>
            ))}
          </div>
        </div>

        {/* Amount */}
        <div>
          <label style={{
            display: 'block', fontFamily: 'var(--font-mono)',
            fontSize: '0.75rem', color: 'var(--text-muted)',
            textTransform: 'uppercase', letterSpacing: '0.06em',
            marginBottom: 'var(--space-2)',
          }}>
            {'Bet Amount'}
          </label>
          <div style={{ position: 'relative' }}>
            <input
              className="input"
              type="number"
              placeholder="0.0"
              min="0"
              step="0.01"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              style={{ paddingRight: 60 }}
            />
            <span style={{
              position: 'absolute', right: 'var(--space-4)',
              top: '50%', transform: 'translateY(-50%)',
              fontFamily: 'var(--font-mono)', fontSize: '0.78rem',
              color: 'var(--text-muted)', pointerEvents: 'none',
            }}>
              {'STRK'}
            </span>
          </div>
        </div>

        {/* Preview */}
        {targetAddress && streakDays && amount && (
          <div style={{
            padding: 'var(--space-3)',
            background: 'var(--bg-overlay)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)',
            fontFamily: 'var(--font-mono)', fontSize: '0.78rem',
            lineHeight: 1.7,
          }}>
            <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{'Bet summary'}</div>
            <div style={{ color: 'var(--text-primary)' }}>
              {'Betting '}
              <span style={{ color: 'var(--amber)' }}>{amount + ' STRK'}</span>
              {' that '}
              <span style={{ color: 'var(--green-core)' }}>{formatAddress(targetAddress)}</span>
              {' will hit a '}
              <span style={{ color: 'var(--amber)' }}>{streakDays + ' day'}</span>
              {' streak.'}
            </div>
          </div>
        )}

        {displayError && (
          <div className="toast toast--error">
            <span>{'!'}</span>
            <span>{displayError}</span>
          </div>
        )}

        <button
          className="btn btn--primary"
          onClick={handleSubmit}
          disabled={loading}
          style={{ width: '100%', justifyContent: 'center' }}
        >
          {loading ? (
            <div className="row gap-2">
              <div className="spinner" style={{ width: 16, height: 16 }} />
              <span>{'Placing bet...'}</span>
            </div>
          ) : 'Place Bet'}
        </button>
      </div>
    </div>
  )
}

function HowItWorksCard() {
  const steps = [
    { n: '01', title: 'Pick a friend',    body: 'Enter the Starknet wallet address of someone whose streak you want to bet on.' },
    { n: '02', title: 'Set a target',     body: 'Choose how many consecutive days of grass proofs you think they can hit.' },
    { n: '03', title: 'Stake STRK',       body: 'Commit STRK to the bet. If your friend hits the target, you win double. If they fail, you lose.' },
    { n: '04', title: 'Resolve the bet',  body: 'Once the target streak is reached or broken, resolve the bet to distribute the funds.' },
  ]

  return (
    <div className="card">
      <div style={{
        fontFamily: 'var(--font-display)', fontWeight: 700,
        fontSize: '1rem', marginBottom: 'var(--space-4)',
        color: 'var(--text-primary)',
      }}>
        {'How Grass Gang works'}
      </div>
      <div className="stack gap-3">
        {steps.map(step => (
          <div key={step.n} className="row gap-3" style={{ alignItems: 'flex-start' }}>
            <div style={{
              width: 28, height: 28, borderRadius: 'var(--radius-sm)',
              background: 'var(--green-glow)', border: '1px solid var(--green-dim)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-mono)', fontSize: '0.7rem',
              color: 'var(--green-core)', fontWeight: 700, flexShrink: 0,
            }}>
              {step.n}
            </div>
            <div>
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.82rem',
                color: 'var(--text-primary)', fontWeight: 600, marginBottom: 2,
              }}>
                {step.title}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                {step.body}
              </div>
            </div>
          </div>
        ))}
      </div>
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
      <h2>{'Connect your wallet'}</h2>
      <p style={{ maxWidth: 340 }}>
        {'You need a Starknet wallet to place bets on Grass Gang.'}
      </p>
      <Link to="/" className="btn btn--primary btn--lg">
        {'Connect Wallet'}
      </Link>
    </div>
  )
}

// ── Main GrassGang page ────────────────────────────────────────
export default function GrassGang() {
  const { isConnected, dbUser, address } = useWallet()

  const [stakes,       setStakes]       = useState([])
  const [loading,      setLoading]      = useState(false)
  const [stakeLoading, setStakeLoading] = useState(false)
  const [stakeError,   setStakeError]   = useState(null)
  const [resolving,    setResolving]    = useState(null)
  const [tab,          setTab]          = useState('active')
  const [successMsg,   setSuccessMsg]   = useState(null)

  // ── Fetch all stakes involving the current user ───────────────
  const fetchStakes = useCallback(async () => {
    if (!dbUser?.id) return
    setLoading(true)
    try {
      const { data, error } = await gangStakesTable()
        .select('*, staker:staker_id(id, wallet_address, stark_name), target:target_id(id, wallet_address, stark_name)')
        .or('staker_id.eq.' + dbUser.id + ',target_id.eq.' + dbUser.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setStakes(data ?? [])
    } catch (err) {
      console.error('[GrassGang] fetchStakes failed:', err)
    } finally {
      setLoading(false)
    }
  }, [dbUser?.id])

  useEffect(() => {
    if (isConnected && dbUser?.id) fetchStakes()
  }, [isConnected, dbUser?.id, fetchStakes])

  // ── Place a new stake ─────────────────────────────────────────
  const handlePlaceStake = async ({ targetAddress, streakDays, amount }) => {
    if (!dbUser?.id) return
    setStakeLoading(true)
    setStakeError(null)

    try {
      // Find target user by wallet address
      const { data: targetUser, error: findErr } = await usersTable()
        .select('id, wallet_address')
        .eq('wallet_address', targetAddress.toLowerCase())
        .maybeSingle()

      if (findErr) throw findErr

      if (!targetUser) {
        setStakeError('Wallet address not found. The target must have connected to GrassFi at least once.')
        setStakeLoading(false)
        return
      }

      if (targetUser.id === dbUser.id) {
        setStakeError('You cannot bet on yourself.')
        setStakeLoading(false)
        return
      }

      // Insert stake
      const { error: insertErr } = await gangStakesTable()
        .insert({
          staker_id:          dbUser.id,
          target_id:          targetUser.id,
          amount_strk:        amount,
          target_streak_days: streakDays,
          resolved:           false,
        })

      if (insertErr) throw insertErr

      setSuccessMsg('Bet placed! Watching for ' + streakDays + ' day streak.')
      setTimeout(() => setSuccessMsg(null), 4000)
      await fetchStakes()
    } catch (err) {
      setStakeError(err?.message ?? 'Failed to place bet.')
    } finally {
      setStakeLoading(false)
    }
  }

  // ── Resolve a stake ───────────────────────────────────────────
const handleResolve = async (stakeId) => {
    setResolving(stakeId)
    try {
      const url    = import.meta.env.VITE_SUPABASE_URL + '/functions/v1/resolve-gang'
      const apiKey = import.meta.env.VITE_SUPABASE_ANON_KEY

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': 'Bearer ' + apiKey,
          'apikey':        apiKey,
        },
        body: JSON.stringify({ stake_id: stakeId }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Resolve failed')

      setSuccessMsg(data.staker_won
        ? 'Bet resolved — staker wins!'
        : 'Bet resolved — target wins!')
      setTimeout(() => setSuccessMsg(null), 4000)
      await fetchStakes()
    } catch (err) {
      console.error('[GrassGang] resolve failed:', err)
    } finally {
      setResolving(null)
    }
  }

  if (!isConnected) return <NotConnected />

  const activeStakes   = stakes.filter(s => !s.resolved)
  const resolvedStakes = stakes.filter(s => s.resolved)
  const displayStakes  = tab === 'active' ? activeStakes : resolvedStakes

  return (
    <main className="page">
      <div className="container" style={{ padding: 'var(--space-8) var(--space-6)' }}>

        {/* Header */}
        <div style={{ marginBottom: 'var(--space-8)' }}>
          <div className="stat-label" style={{ marginBottom: 'var(--space-1)' }}>{'Social'}</div>
          <h2>{'Grass Gang'}</h2>
          <p style={{ marginTop: 'var(--space-2)', maxWidth: 500 }}>
            {'Bet STRK on your friends hitting their streak targets. Win double if they succeed, lose your stake if they fail.'}
          </p>
        </div>

        {/* Success banner */}
        {successMsg && (
          <div className="toast toast--success" style={{ marginBottom: 'var(--space-4)' }}>
            <span>{'v'}</span>
            <span>{successMsg}</span>
          </div>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 'var(--space-6)', alignItems: 'start',
        }}>

          {/* Left — form + how it works */}
          <div className="stack gap-4">
            <PlaceStakeForm
              onSubmit={handlePlaceStake}
              loading={stakeLoading}
              error={stakeError}
            />
            <HowItWorksCard />
          </div>

          {/* Right — stakes list */}
          <div className="stack gap-4">

            {/* Tabs */}
            <div className="row gap-2">
              {[
                { id: 'active',   label: 'Active (' + activeStakes.length + ')' },
                { id: 'resolved', label: 'Resolved (' + resolvedStakes.length + ')' },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  style={{
                    padding: 'var(--space-2) var(--space-4)',
                    background: tab === t.id ? 'var(--green-glow)' : 'var(--bg-raised)',
                    border: '1px solid ' + (tab === t.id ? 'var(--green-dim)' : 'var(--border-mid)'),
                    borderRadius: 'var(--radius-full)',
                    fontFamily: 'var(--font-mono)', fontSize: '0.8rem',
                    color: tab === t.id ? 'var(--green-core)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Loading */}
            {loading && (
              <div className="stack gap-3">
                {[0, 1, 2].map(i => (
                  <div key={i} className="card">
                    <div className="skeleton" style={{ height: 16, width: '60%', marginBottom: 'var(--space-3)' }} />
                    <div className="skeleton" style={{ height: 60, marginBottom: 'var(--space-3)' }} />
                    <div className="skeleton" style={{ height: 12, width: '40%' }} />
                  </div>
                ))}
              </div>
            )}

            {/* Empty state */}
            {!loading && displayStakes.length === 0 && (
              <div style={{
                textAlign: 'center', padding: 'var(--space-12)',
                background: 'var(--bg-surface)',
                border: '1px dashed var(--border-mid)',
                borderRadius: 'var(--radius-lg)',
              }}>
                <div style={{
                  fontFamily: 'var(--font-display)', fontWeight: 700,
                  color: 'var(--text-muted)', marginBottom: 'var(--space-2)',
                }}>
                  {tab === 'active' ? 'No active bets' : 'No resolved bets'}
                </div>
                <div style={{
                  fontFamily: 'var(--font-mono)', fontSize: '0.78rem',
                  color: 'var(--text-muted)',
                }}>
                  {tab === 'active'
                    ? 'Place a bet on a friend to get started.'
                    : 'Resolved bets will appear here.'}
                </div>
              </div>
            )}

            {/* Stakes */}
            {!loading && displayStakes.map(stake => (
              <StakeCard
                key={stake.id}
                stake={stake}
                currentUserId={dbUser?.id}
                onResolve={handleResolve}
                resolving={resolving}
              />
            ))}

            {/* Stats */}
            {stakes.length > 0 && (
              <div style={{
                padding: 'var(--space-4)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
                gap: 'var(--space-4)', textAlign: 'center',
              }}>
                {[
                  { label: 'Total Bets',  value: stakes.length.toString() },
                  { label: 'Active',      value: activeStakes.length.toString(), color: 'var(--amber)' },
                  {
                    label: 'Total Staked',
                    value: stakes.reduce((s, st) => s + Number(st.amount_strk), 0).toFixed(2),
                    color: 'var(--green-core)',
                    unit:  'STRK',
                  },
                ].map(item => (
                  <div key={item.label}>
                    <div style={{
                      fontFamily: 'var(--font-display)', fontWeight: 700,
                      fontSize: '1.2rem',
                      color: item.color || 'var(--text-primary)',
                    }}>
                      {item.value}
                      {item.unit && (
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginLeft: 4, fontFamily: 'var(--font-mono)' }}>
                          {item.unit}
                        </span>
                      )}
                    </div>
                    <div className="stat-label">{item.label}</div>
                  </div>
                ))}
              </div>
            )}

          </div>
        </div>
      </div>
    </main>
  )
}