import { useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useWallet } from '@/hooks/useWallet.js'
import { useStaking } from '@/hooks/useStaking.js'
import YieldTicker from '@/components/YieldTicker.jsx'

function Tab({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1,
        padding: 'var(--space-3)',
        background: active ? 'var(--bg-raised)' : 'transparent',
        border: 'none',
        borderBottom: active
          ? '2px solid var(--green-core)'
          : '2px solid transparent',
        color: active ? 'var(--text-primary)' : 'var(--text-muted)',
        fontFamily: 'var(--font-display)',
        fontWeight: 700,
        fontSize: '0.9rem',
        cursor: 'pointer',
        transition: 'all var(--transition-fast)',
        letterSpacing: '0.02em',
      }}
    >
      {label}
    </button>
  )
}

function AmountInput({ value, onChange, max, label, symbol }) {
  symbol = symbol || 'STRK'
  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: 'var(--space-2)',
      }}>
        <label style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
        }}>
          {label}
        </label>
        <button
          onClick={() => onChange(max.toString())}
          style={{
            background: 'var(--green-glow)',
            border: '1px solid var(--green-dim)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--green-core)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.7rem',
            padding: '2px 8px',
            cursor: 'pointer',
            letterSpacing: '0.06em',
          }}
        >
          {'MAX'}
        </button>
      </div>
      <div style={{ position: 'relative' }}>
        <input
          type="number"
          className="input"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="0.0"
          min="0"
          step="0.01"
          style={{ paddingRight: 60 }}
        />
        <span style={{
          position: 'absolute',
          right: 'var(--space-4)',
          top: '50%',
          transform: 'translateY(-50%)',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.82rem',
          color: 'var(--text-muted)',
          pointerEvents: 'none',
        }}>
          {symbol}
        </span>
      </div>
      <div style={{
        marginTop: 'var(--space-1)',
        fontSize: '0.72rem',
        color: 'var(--text-muted)',
        fontFamily: 'var(--font-mono)',
      }}>
        {'Available: '}{max.toLocaleString(undefined, { maximumFractionDigits: 4 })}{' '}{symbol}
      </div>
    </div>
  )
}

function TxBanner({ status, txHash, onDismiss }) {
  if (!status) return null

  const configs = {
    pending: { cls: 'toast toast--warn',    msg: 'Transaction pending...', icon: 'o' },
    success: { cls: 'toast toast--success', msg: 'Transaction confirmed!', icon: 'v' },
    failed:  { cls: 'toast toast--error',   msg: 'Transaction failed.',    icon: '!' },
  }

  const config = configs[status]
  if (!config) return null

  return (
  <div
  className={config.cls}
  style={{ marginBottom: 'var(--space-4)', justifyContent: 'space-between' }}
>
  <div className="row gap-2">
    <span>{config.icon}</span>
    <span>{config.msg}</span>

    {txHash && (
      <a
        href={'https://starkscan.co/tx/' + txHash}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          color: 'inherit',
          textDecoration: 'underline',
          fontSize: '0.8rem',
        }}
      >
        View on Starkscan
      </a>
    )}
  </div>

  <button
    onClick={onDismiss}
    style={{
      background: 'none',
      border: 'none',
      color: 'inherit',
      cursor: 'pointer',
      fontSize: '1rem',
      padding: 0,
    }}
  >
    x
  </button>
</div>
  )
}

function MultiplierPreview({ currentMultiplier, apy }) {
  const tiers = [
    { label: 'Current', mult: currentMultiplier, color: 'var(--text-muted)',   streak: '0d'  },
    { label: '3 days',  mult: 1.5,               color: 'var(--amber)',        streak: '3d'  },
    { label: '7 days',  mult: 2.0,               color: 'var(--green-core)',   streak: '7d'  },
    { label: '30 days', mult: 3.0,               color: 'var(--gold)',         streak: '30d' },
  ]

  return (
    <div className="card">
      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 'var(--space-4)', color: 'var(--text-primary)' }}>
        {'Yield Potential'}
      </div>
      <div className="stack gap-2">
        {tiers.map(tier => (
          <div key={tier.label} className="row" style={{
            justifyContent: 'space-between',
            padding: 'var(--space-2) var(--space-3)',
            background: tier.mult === currentMultiplier ? 'var(--bg-overlay)' : 'transparent',
            borderRadius: 'var(--radius-md)',
            border: tier.mult === currentMultiplier ? '1px solid var(--border-mid)' : '1px solid transparent',
          }}>
            <div className="row gap-2">
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)', minWidth: 48 }}>
                {tier.streak}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {tier.label}
              </span>
              {tier.mult === currentMultiplier && (
                <span className="badge badge--green" style={{ fontSize: '0.6rem' }}>{'now'}</span>
              )}
            </div>
            <div className="row gap-3">
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {(apy * tier.mult).toFixed(1)}{'% APY'}
              </span>
              <span style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '0.9rem',
                color: tier.color,
                minWidth: 36,
                textAlign: 'right',
              }}>
                {tier.mult.toFixed(1)}{'x'}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div style={{
        marginTop: 'var(--space-4)',
        padding: 'var(--space-3)',
        background: 'var(--bg-overlay)',
        borderRadius: 'var(--radius-md)',
        fontSize: '0.75rem',
        color: 'var(--text-muted)',
        fontFamily: 'var(--font-mono)',
        lineHeight: 1.6,
      }}>
        {'Touch grass daily to grow your streak and unlock higher multipliers. Missing a day resets your streak to zero.'}
      </div>
    </div>
  )
}

function NotConnected() {
  return (
    <div className="center" style={{
      minHeight: 'calc(100dvh - var(--nav-height))',
      flexDirection: 'column',
      gap: 'var(--space-6)',
      textAlign: 'center',
      padding: 'var(--space-8)',
    }}>
      <h2>{'Connect your wallet to stake'}</h2>
      <p style={{ maxWidth: 340 }}>
        {'You need a Starknet wallet to stake STRK and earn yield.'}
      </p>
      <Link to="/" className="btn btn--primary btn--lg">
        {'Connect Wallet'}
      </Link>
    </div>
  )
}

export default function Stake() {
  const { isConnected } = useWallet()
  const {
    stakedBalance,
    walletBalance,
    pendingYield,
    apy,
    stake,
    unstake,
    claimYield,
    loading,
    error,
    txHash,
    txStatus,
    clearTx,
  } = useStaking()

  const [tab, setTab]           = useState('stake')
  const [amount, setAmount]     = useState('')
  const [localError, setLocalError] = useState(null)

  const currentMultiplier = 1.0

  if (!isConnected) return <NotConnected />

  const handleSubmit = async () => {
    setLocalError(null)
    const parsed = parseFloat(amount)

    if (!parsed || parsed <= 0) {
      setLocalError('Please enter a valid amount.')
      return
    }
    if (tab === 'stake' && parsed > walletBalance) {
      setLocalError('Amount exceeds wallet balance.')
      return
    }
    if (tab === 'unstake' && parsed > stakedBalance) {
      setLocalError('Amount exceeds staked balance.')
      return
    }

    try {
      if (tab === 'stake') {
        await stake(parsed)
      } else {
        await unstake(parsed)
      }
      setAmount('')
    } catch {
      // error surfaced via hook
    }
  }

  const handleClaim = async () => {
    setLocalError(null)
    try {
      await claimYield()
    } catch {
      // error surfaced via hook
    }
  }

  const displayError = localError || error

  const positionItems = [
    { label: 'Staked',         value: stakedBalance === 0 ? '--' : stakedBalance.toFixed(4),  unit: 'STRK', color: 'var(--amber)' },
    { label: 'Wallet Balance', value: walletBalance === 0 ? '--' : walletBalance.toFixed(4),  unit: 'STRK', color: 'var(--text-primary)' },
    { label: 'Pending Yield',  value: pendingYield === 0  ? '--' : pendingYield.toFixed(6),   unit: 'STRK', color: 'var(--green-core)' },
    {
      label: 'Multiplier',
      value: currentMultiplier.toFixed(1) + 'x',
      unit: '',
      color: currentMultiplier >= 3 ? 'var(--gold)'
           : currentMultiplier >= 2 ? 'var(--green-core)'
           : currentMultiplier >= 1.5 ? 'var(--amber)'
           : 'var(--text-muted)',
    },
  ]

  return (
    <main className="page">
      <div className="container" style={{ padding: 'var(--space-8) var(--space-6)' }}>

        {/* Header */}
        <div style={{ marginBottom: 'var(--space-8)' }}>
          <div className="stat-label" style={{ marginBottom: 'var(--space-1)' }}>{'Yield Vault'}</div>
          <h2>{'Stake STRK'}</h2>
          <p style={{ marginTop: 'var(--space-2)', maxWidth: 500 }}>
            {'Deposit STRK to start earning yield. Touch grass daily to unlock multipliers up to 3x.'}
          </p>
        </div>

        {/* TX banner */}
        <TxBanner status={txStatus} txHash={txHash} onDismiss={clearTx} />

        {/* Main grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 'var(--space-6)',
          alignItems: 'start',
        }}>

          {/* Left — form */}
          <div className="stack gap-4">

            <YieldTicker
              stakedAmount={stakedBalance}
              apy={apy}
              multiplier={currentMultiplier}
              startValue={pendingYield}
            />

            <div className="card">
              {/* Tabs */}
              <div className="row" style={{ borderBottom: '1px solid var(--border-subtle)', marginBottom: 'var(--space-5)' }}>
                <Tab
                  label="Stake"
                  active={tab === 'stake'}
                  onClick={() => { setTab('stake'); setAmount(''); setLocalError(null) }}
                />
                <Tab
                  label="Unstake"
                  active={tab === 'unstake'}
                  onClick={() => { setTab('unstake'); setAmount(''); setLocalError(null) }}
                />
              </div>

              <div className="stack gap-4">
                <AmountInput
                  label={tab === 'stake' ? 'Amount to stake' : 'Amount to unstake'}
                  value={amount}
                  onChange={setAmount}
                  max={tab === 'stake' ? walletBalance : stakedBalance}
                />

                {displayError && (
                  <div className="toast toast--error">
                    <span>{'!'}</span>
                    <span>{displayError}</span>
                  </div>
                )}

                {amount && parseFloat(amount) > 0 && (
                  <div style={{
                    padding: 'var(--space-3)',
                    background: 'var(--bg-overlay)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                  }}>
                    <div className="row" style={{ justifyContent: 'space-between', marginBottom: 'var(--space-1)' }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {tab === 'stake' ? 'New staked balance' : 'Remaining staked'}
                      </span>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                        {tab === 'stake'
                          ? (stakedBalance + (parseFloat(amount) || 0)).toFixed(4) + ' STRK'
                          : Math.max(0, stakedBalance - (parseFloat(amount) || 0)).toFixed(4) + ' STRK'
                        }
                      </span>
                    </div>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {'Effective APY'}
                      </span>
                      <span style={{ fontSize: '0.82rem', color: 'var(--green-core)', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                        {(apy * currentMultiplier).toFixed(1) + '%'}
                      </span>
                    </div>
                  </div>
                )}

                <button
                  className="btn btn--primary"
                  onClick={handleSubmit}
                  disabled={loading || !amount || parseFloat(amount) <= 0}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  {loading ? (
                    <div className="row gap-2">
                      <div className="spinner" style={{ width: 16, height: 16 }} />
                      <span>{tab === 'stake' ? 'Staking...' : 'Unstaking...'}</span>
                    </div>
                  ) : (
                    <span>{tab === 'stake' ? 'Stake STRK' : 'Unstake STRK'}</span>
                  )}
                </button>

                {pendingYield > 0 && (
                  <button
                    className="btn btn--outline"
                    onClick={handleClaim}
                    disabled={loading}
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    {loading ? 'Claiming...' : 'Claim ' + pendingYield.toFixed(6) + ' STRK'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right — info */}
          <div className="stack gap-4">

            <div className="card">
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 'var(--space-4)', color: 'var(--text-primary)' }}>
                {'Your Position'}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                {positionItems.map(item => (
                  <div key={item.label}>
                    <div className="stat-label">{item.label}</div>
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', color: item.color, marginTop: 2 }}>
                      {item.value}
                      {item.unit ? (
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: 4, fontFamily: 'var(--font-mono)' }}>
                          {item.unit}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
              {stakedBalance === 0 && (
                <div style={{
                  marginTop: 'var(--space-4)',
                  padding: 'var(--space-3)',
                  background: 'var(--bg-overlay)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.78rem',
                  color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)',
                  textAlign: 'center',
                }}>
                  {'No position yet. Stake STRK to start earning.'}
                </div>
              )}
            </div>

            <MultiplierPreview currentMultiplier={currentMultiplier} apy={apy} />

            <div style={{
              padding: 'var(--space-4)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
              lineHeight: 1.7,
            }}>
              <div style={{ color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>
                {'How yield works'}
              </div>
              {'Yield accrues continuously based on your staked balance and effective APY. Your effective APY is your base APY multiplied by your current streak multiplier. Claim at any time — there is no lockup period.'}
            </div>

          </div>
        </div>
      </div>
    </main>
  )
}