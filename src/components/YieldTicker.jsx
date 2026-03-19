import { useState, useEffect, useRef } from 'react'

/**
 * YieldTicker — animated real-time yield accumulation display.
 *
 * Shows yield ticking up in real time based on:
 *   stakedAmount × effectiveApy / 365 / 86400 per second
 *
 * Props:
 *   stakedAmount   — STRK staked
 *   apy            — base APY (e.g. 8.4 for 8.4%)
 *   multiplier     — streak multiplier (e.g. 2.0)
 *   startValue     — already earned yield (seed value)
 */
export default function YieldTicker({
  stakedAmount = 0,
  apy = 8.4,
  multiplier = 1.0,
  startValue = 0,
}) {
  const effectiveApy = apy * multiplier
  const perSecond = stakedAmount > 0
    ? (stakedAmount * effectiveApy / 100) / 365 / 86400
    : 0

  const [displayed, setDisplayed] = useState(startValue)
  const accumulated = useRef(startValue)
  const rafId = useRef(null)
  const lastTime = useRef(null)

  useEffect(() => {
    accumulated.current = startValue
    setDisplayed(startValue)
  }, [startValue])

  useEffect(() => {
    if (perSecond <= 0) return

    const tick = (timestamp) => {
      if (lastTime.current !== null) {
        const delta = (timestamp - lastTime.current) / 1000
        accumulated.current += perSecond * delta
        setDisplayed(accumulated.current)
      }
      lastTime.current = timestamp
      rafId.current = requestAnimationFrame(tick)
    }

    rafId.current = requestAnimationFrame(tick)
    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current)
      lastTime.current = null
    }
  }, [perSecond])

  const formatted = displayed.toFixed(8)
  const [whole, decimal] = formatted.split('.')

  // Split decimal into stable prefix + ticking suffix
  const stableDecimals = decimal.slice(0, 4)
  const tickingDecimals = decimal.slice(4)

  return (
    <div style={{
      background: 'var(--bg-raised)',
      border: '1px solid var(--border-bright)',
      borderRadius: 'var(--radius-lg)',
      padding: 'var(--space-5)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Glow pulse when earning */}
      {perSecond > 0 && (
        <div style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(ellipse at 50% 100%, #3ddc6e08 0%, transparent 60%)',
          pointerEvents: 'none',
          animation: 'pulse-green 3s infinite',
        }} />
      )}

      <div className="stat-label" style={{ marginBottom: 'var(--space-2)' }}>
        {'Yield Earned (STRK)'}
      </div>

      {/* Ticker display */}
      <div style={{
        fontFamily: 'var(--font-mono)',
        fontSize: 'clamp(1.4rem, 3vw, 2rem)',
        fontWeight: 500,
        letterSpacing: '-0.02em',
        display: 'flex',
        alignItems: 'baseline',
        gap: 1,
        flexWrap: 'wrap',
      }}>
        {/* Whole number */}
        <span style={{ color: 'var(--text-primary)' }}>{whole}</span>
        <span style={{ color: 'var(--border-mid)' }}>{'.'}</span>
        {/* Stable decimals */}
        <span style={{ color: 'var(--green-core)' }}>{stableDecimals}</span>
        {/* Ticking decimals */}
        <span style={{
          color: perSecond > 0 ? 'var(--green-bright)' : 'var(--text-muted)',
          opacity: perSecond > 0 ? 1 : 0.4,
        }}>
          {tickingDecimals}
        </span>
      </div>

      {/* Rate row */}
      <div className="row gap-3" style={{ marginTop: 'var(--space-3)', flexWrap: 'wrap' }}>
        <div style={{
          fontSize: '0.72rem',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-muted)',
        }}>
          {perSecond > 0
            ? `+${perSecond.toFixed(10)} STRK/sec`
            : 'Stake STRK to start earning'}
        </div>

        {multiplier > 1 && (
          <span className="badge badge--green" style={{ fontSize: '0.65rem' }}>
            {`${multiplier.toFixed(1)}x multiplier`}
          </span>
        )}
      </div>

      {/* APY breakdown */}
      <div style={{
        marginTop: 'var(--space-3)',
        paddingTop: 'var(--space-3)',
        borderTop: '1px solid var(--border-subtle)',
        display: 'flex',
        gap: 'var(--space-6)',
        flexWrap: 'wrap',
      }}>
        <div>
          <div className="stat-label">{'Base APY'}</div>
          <div style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            color: 'var(--text-secondary)',
          }}>
            {`${apy.toFixed(1)}%`}
          </div>
        </div>
        <div>
          <div className="stat-label">{'Effective APY'}</div>
          <div style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            color: 'var(--green-core)',
          }}>
            {`${effectiveApy.toFixed(1)}%`}
          </div>
        </div>
        <div>
          <div className="stat-label">{'Multiplier'}</div>
          <div style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            color: multiplier >= 3
              ? 'var(--gold)'
              : multiplier >= 2
              ? 'var(--green-core)'
              : multiplier >= 1.5
              ? 'var(--amber)'
              : 'var(--text-muted)',
          }}>
            {`${multiplier.toFixed(1)}x`}
          </div>
        </div>
      </div>
    </div>
  )
}