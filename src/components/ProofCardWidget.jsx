/**
 * ProofCardWidget — renders the visual proof card.
 * Used both on the ProofCard page and as a shareable preview.
 *
 * Props:
 *   proof       — proof row from DB
 *   user        — user row from DB
 *   streak      — streak row from DB
 *   compact     — boolean, smaller version for embeds
 */
export default function ProofCardWidget({
  proof,
  user,
  streak,
  compact = false,
}) {
  if (!proof) return null

  const validated  = proof.ai_validated
  const confidence = proof.ai_confidence ?? 0
  const reason     = proof.ai_reason ?? ''
  const photoUrl   = proof.photo_url ?? null
  const submittedAt = proof.submitted_at
    ? new Date(proof.submitted_at).toLocaleDateString('en-US', {
        year: 'month' === 'month' ? undefined : 'numeric',
        month: 'short',
        day:   'numeric',
        year:  'numeric',
      })
    : ''

  const walletDisplay = user?.stark_name
    || (user?.wallet_address
      ? user.wallet_address.slice(0, 10) + '...' + user.wallet_address.slice(-6)
      : 'anon')

  const currentStreak = streak?.current_streak ?? 0
  const multiplier    = streak?.multiplier ?? 1.0

  const multiplierColor = multiplier >= 3.0 ? '#d4af37'
    : multiplier >= 2.0 ? '#3ddc6e'
    : multiplier >= 1.5 ? '#f5a623'
    : '#8aab92'

  const scale = compact ? 0.6 : 1

  return (
    <div style={{
      width:    compact ? 320 : 480,
      minHeight: compact ? 200 : 300,
      background: 'linear-gradient(145deg, #0a1a0e 0%, #0d2416 50%, #071509 100%)',
      border: '1px solid ' + (validated ? '#3ddc6e44' : '#ff4d4d33'),
      borderRadius: 16 * scale,
      overflow: 'hidden',
      position: 'relative',
      fontFamily: 'var(--font-mono)',
      boxShadow: validated
        ? '0 0 40px #3ddc6e22, 0 8px 32px rgba(0,0,0,0.6)'
        : '0 8px 32px rgba(0,0,0,0.6)',
      flexShrink: 0,
    }}>
      {/* Top accent line */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        height: 3,
        background: validated
          ? 'linear-gradient(90deg, transparent, #3ddc6e, transparent)'
          : 'linear-gradient(90deg, transparent, #ff4d4d, transparent)',
      }} />

      {/* Grid background */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `
          linear-gradient(#1a2e1e22 1px, transparent 1px),
          linear-gradient(90deg, #1a2e1e22 1px, transparent 1px)
        `,
        backgroundSize: compact ? '20px 20px' : '30px 30px',
        pointerEvents: 'none',
      }} />

      {/* Ambient glow */}
      <div style={{
        position: 'absolute',
        top: '30%', left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '70%', height: '60%',
        borderRadius: '50%',
        background: validated
          ? 'radial-gradient(circle, #3ddc6e0d 0%, transparent 70%)'
          : 'radial-gradient(circle, #ff4d4d08 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <div style={{
        position: 'relative', zIndex: 1,
        padding: compact ? 16 : 24,
        display: 'flex', flexDirection: 'column', gap: compact ? 12 : 16,
      }}>

        {/* Header row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{
              fontFamily: 'var(--font-display)',
              fontSize: compact ? '0.9rem' : '1.1rem',
              fontWeight: 800,
              color: '#3ddc6e',
              letterSpacing: '-0.02em',
              marginBottom: 2,
            }}>
              {'GrassFi'}
            </div>
            <div style={{
              fontSize: compact ? '0.6rem' : '0.7rem',
              color: '#4a6b52',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}>
              {'Proof of Presence'}
            </div>
          </div>

          {/* Validated badge */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: compact ? '3px 8px' : '4px 12px',
            background: validated ? '#3ddc6e22' : '#ff4d4d22',
            border: '1px solid ' + (validated ? '#3ddc6e44' : '#ff4d4d44'),
            borderRadius: 9999,
          }}>
            <div style={{
              width: compact ? 6 : 8, height: compact ? 6 : 8,
              borderRadius: '50%',
              background: validated ? '#3ddc6e' : '#ff4d4d',
            }} />
            <span style={{
              fontSize: compact ? '0.6rem' : '0.7rem',
              color: validated ? '#3ddc6e' : '#ff4d4d',
              fontWeight: 600,
              letterSpacing: '0.06em',
            }}>
              {validated ? 'VERIFIED' : 'REJECTED'}
            </span>
          </div>
        </div>

        {/* Photo + stats row */}
        <div style={{ display: 'flex', gap: compact ? 10 : 14, alignItems: 'flex-start' }}>
          {/* Photo */}
          {photoUrl && (
            <div style={{
              width:  compact ? 72 : 110,
              height: compact ? 72 : 110,
              borderRadius: compact ? 8 : 12,
              overflow: 'hidden',
              flexShrink: 0,
              border: '1px solid ' + (validated ? '#3ddc6e33' : '#ff4d4d33'),
            }}>
              <img
                src={photoUrl}
                alt="Grass proof"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
          )}

          {/* Stats */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: compact ? 6 : 10 }}>

            {/* Wallet */}
            <div>
              <div style={{ fontSize: compact ? '0.58rem' : '0.65rem', color: '#4a6b52', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 }}>
                {'Wallet'}
              </div>
              <div style={{ fontSize: compact ? '0.72rem' : '0.82rem', color: '#e8f5ec', fontWeight: 600 }}>
                {walletDisplay}
              </div>
            </div>

            {/* Streak + multiplier */}
            <div style={{ display: 'flex', gap: compact ? 10 : 16 }}>
              <div>
                <div style={{ fontSize: compact ? '0.58rem' : '0.65rem', color: '#4a6b52', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 }}>
                  {'Streak'}
                </div>
                <div style={{
                  fontSize: compact ? '1rem' : '1.4rem',
                  fontWeight: 800,
                  color: '#3ddc6e',
                  fontFamily: 'var(--font-display)',
                  lineHeight: 1,
                }}>
                  {currentStreak}
                  <span style={{ fontSize: compact ? '0.6rem' : '0.7rem', color: '#4a6b52', marginLeft: 2 }}>{'d'}</span>
                </div>
              </div>
              <div>
                <div style={{ fontSize: compact ? '0.58rem' : '0.65rem', color: '#4a6b52', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 }}>
                  {'Multiplier'}
                </div>
                <div style={{
                  fontSize: compact ? '1rem' : '1.4rem',
                  fontWeight: 800,
                  color: multiplierColor,
                  fontFamily: 'var(--font-display)',
                  lineHeight: 1,
                }}>
                  {multiplier.toFixed(1)}
                  <span style={{ fontSize: compact ? '0.6rem' : '0.7rem', color: '#4a6b52', marginLeft: 2 }}>{'x'}</span>
                </div>
              </div>
            </div>

            {/* Date */}
            <div>
              <div style={{ fontSize: compact ? '0.58rem' : '0.65rem', color: '#4a6b52', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 }}>
                {'Date'}
              </div>
              <div style={{ fontSize: compact ? '0.7rem' : '0.78rem', color: '#8aab92' }}>
                {submittedAt}
              </div>
            </div>
          </div>
        </div>

        {/* AI reason */}
        {reason && !compact && (
          <div style={{
            padding: '10px 14px',
            background: '#0d1a1066',
            border: '1px solid #1a2e1e',
            borderRadius: 8,
          }}>
            <div style={{ fontSize: '0.62rem', color: '#4a6b52', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
              {'Claude Vision'}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#8aab92', lineHeight: 1.55, fontStyle: 'italic' }}>
              {'"'}{reason}{'"'}
            </div>
          </div>
        )}

        {/* Confidence bar */}
        {!compact && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: '0.62rem', color: '#4a6b52', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                {'AI Confidence'}
              </span>
              <span style={{ fontSize: '0.62rem', color: validated ? '#3ddc6e' : '#ff4d4d' }}>
                {(confidence * 100).toFixed(0) + '%'}
              </span>
            </div>
            <div style={{ height: 4, background: '#122016', borderRadius: 9999, overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: (confidence * 100) + '%',
                background: validated ? '#3ddc6e' : '#ff4d4d',
                borderRadius: 9999,
                transition: 'width 1s ease',
              }} />
            </div>
          </div>
        )}

        {/* GPS coords */}
        {proof.lat && proof.lng && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: compact ? '0.6rem' : '0.68rem', color: '#4a6b52', fontFamily: 'var(--font-mono)' }}>
              {proof.lat.toFixed(4) + ', ' + proof.lng.toFixed(4)}
            </div>
            <div style={{ fontSize: compact ? '0.6rem' : '0.68rem', color: '#4a6b52' }}>
              {'grassfi.xyz'}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}