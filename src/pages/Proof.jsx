import { Link } from 'react-router-dom'
import { useWallet } from '@/hooks/useWallet.js'
import { useProof } from '@/hooks/useProof.js'

// ── Step indicator ─────────────────────────────────────────────
function StepRow({ n, label, done, active, children }) {
  return (
    <div style={{
      display: 'flex',
      gap: 'var(--space-4)',
      opacity: !done && !active ? 0.45 : 1,
      transition: 'opacity var(--transition-base)',
    }}>
      {/* Number / tick */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
        <div style={{
          width: 36, height: 36,
          borderRadius: '50%',
          background: done
            ? 'var(--green-core)'
            : active
            ? 'var(--bg-overlay)'
            : 'var(--bg-raised)',
          border: done
            ? '2px solid var(--green-core)'
            : active
            ? '2px solid var(--green-core)'
            : '2px solid var(--border-mid)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'var(--font-display)',
          fontWeight: 800,
          fontSize: '0.85rem',
          color: done
            ? 'var(--bg-base)'
            : active
            ? 'var(--green-core)'
            : 'var(--text-muted)',
          flexShrink: 0,
          boxShadow: active ? '0 0 12px var(--green-glow)' : 'none',
          transition: 'all var(--transition-base)',
        }}>
          {done ? 'v' : n}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, paddingBottom: 'var(--space-6)' }}>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 700,
          fontSize: '1rem',
          color: active || done ? 'var(--text-primary)' : 'var(--text-muted)',
          marginBottom: active || done ? 'var(--space-3)' : 0,
        }}>
          {label}
        </div>
        {(active || done) && children}
      </div>
    </div>
  )
}

// ── GPS step ───────────────────────────────────────────────────
function GpsStep({ location, isLocating, onGetLocation }) {
  return (
    <div className="stack gap-3">
      {location ? (
        <div style={{
          padding: 'var(--space-4)',
          background: '#0d2416',
          border: '1px solid var(--green-dim)',
          borderRadius: 'var(--radius-md)',
        }}>
          <div className="row gap-2" style={{ marginBottom: 'var(--space-2)' }}>
            <span style={{ color: 'var(--green-core)', fontSize: '0.8rem' }}>{'v'}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--green-core)' }}>
              {'Location captured'}
            </span>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {'Lat: '}{location.lat.toFixed(6)}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {'Lng: '}{location.lng.toFixed(6)}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {'Accuracy: '}{location.accuracy.toFixed(0)}{'m'}
          </div>
        </div>
      ) : (
        <div style={{
          padding: 'var(--space-4)',
          background: 'var(--bg-raised)',
          border: '1px solid var(--border-mid)',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.82rem',
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
          lineHeight: 1.6,
        }}>
          {'We need your GPS location to verify you are outside. Your coordinates are stored only as proof metadata.'}
        </div>
      )}

      <button
        className={'btn ' + (location ? 'btn--ghost' : 'btn--primary')}
        onClick={onGetLocation}
        disabled={isLocating}
        style={{ alignSelf: 'flex-start' }}
      >
        {isLocating ? (
          <div className="row gap-2">
            <div className="spinner" style={{ width: 16, height: 16 }} />
            <span>{'Locating...'}</span>
          </div>
        ) : location ? 'Refresh Location' : 'Get My Location'}
      </button>
    </div>
  )
}

// ── Camera step ────────────────────────────────────────────────
function CameraStep({ photoPreview, hasPhoto, onCapture, onClear, fileInputRef, onFileChange }) {
  return (
    <div className="stack gap-3">
      {/* Hidden file input — capture="environment" opens rear camera on mobile */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        capture="environment"
        onChange={onFileChange}
        style={{ display: 'none' }}
      />

      {hasPhoto && photoPreview ? (
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <img
            src={photoPreview}
            alt="Grass proof preview"
            style={{
              width: '100%',
              maxWidth: 400,
              aspectRatio: '4/3',
              objectFit: 'cover',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-mid)',
              display: 'block',
            }}
          />
          {/* Remove button */}
          <button
            onClick={onClear}
            style={{
              position: 'absolute',
              top: 8, right: 8,
              width: 28, height: 28,
              borderRadius: '50%',
              background: 'rgba(7,15,9,0.85)',
              border: '1px solid var(--border-mid)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.8rem',
            }}
          >
            {'x'}
          </button>
        </div>
      ) : (
        /* Upload zone */
        <div
          onClick={onCapture}
          style={{
            width: '100%',
            maxWidth: 400,
            aspectRatio: '4/3',
            border: '2px dashed var(--border-mid)',
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 'var(--space-3)',
            cursor: 'pointer',
            background: 'var(--bg-raised)',
            transition: 'all var(--transition-base)',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'var(--green-core)'
            e.currentTarget.style.background = 'var(--bg-overlay)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--border-mid)'
            e.currentTarget.style.background = 'var(--bg-raised)'
          }}
        >
          <div style={{
            width: 56, height: 56,
            borderRadius: 'var(--radius-lg)',
            background: 'var(--green-glow)',
            border: '1px solid var(--green-dim)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.4rem',
          }}>
            {'C'}
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
              {'Take a photo'}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {'Tap to open camera or select a file'}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
              {'JPEG, PNG, WEBP, HEIC up to 5MB'}
            </div>
          </div>
        </div>
      )}

      {!hasPhoto && (
        <button
          className="btn btn--primary"
          onClick={onCapture}
          style={{ alignSelf: 'flex-start' }}
        >
          {'Open Camera'}
        </button>
      )}
    </div>
  )
}

// ── Submit step ────────────────────────────────────────────────
function SubmitStep({ hasPhoto, hasLocation, isBusy, status, error, onSubmit }) {
  const ready = hasPhoto && hasLocation

  return (
    <div className="stack gap-4">
      {/* Checklist */}
      <div className="stack gap-2">
        {[
          { label: 'GPS location',  done: hasLocation },
          { label: 'Photo taken',   done: hasPhoto },
        ].map(item => (
          <div key={item.label} className="row gap-2">
            <div style={{
              width: 18, height: 18,
              borderRadius: '50%',
              background: item.done ? 'var(--green-core)' : 'var(--bg-overlay)',
              border: '1px solid ' + (item.done ? 'var(--green-core)' : 'var(--border-mid)'),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.6rem',
              color: item.done ? 'var(--bg-base)' : 'var(--text-muted)',
              flexShrink: 0,
            }}>
              {item.done ? 'v' : ''}
            </div>
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.82rem',
              color: item.done ? 'var(--text-primary)' : 'var(--text-muted)',
            }}>
              {item.label}
            </span>
          </div>
        ))}
      </div>

      {/* Status messages */}
      {status === 'uploading' && (
        <div className="toast toast--warn">
          <div className="spinner" style={{ width: 16, height: 16 }} />
          <span>{'Uploading photo...'}</span>
        </div>
      )}
      {status === 'validating' && (
        <div className="toast toast--warn">
          <div className="spinner" style={{ width: 16, height: 16 }} />
          <span>{'Claude Vision is verifying your grass...'}</span>
        </div>
      )}
      {error && (
        <div className="toast toast--error">
          <span>{'!'}</span>
          <span>{error}</span>
        </div>
      )}

      {!ready && (
        <div style={{
          padding: 'var(--space-3)',
          background: 'var(--bg-overlay)',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
        }}>
          {'Complete the steps above before submitting.'}
        </div>
      )}

      <button
        className="btn btn--primary btn--lg"
        onClick={onSubmit}
        disabled={!ready || isBusy}
        style={{ alignSelf: 'flex-start' }}
      >
        {isBusy ? (
          <div className="row gap-2">
            <div className="spinner" style={{ width: 16, height: 16 }} />
            <span>{'Submitting...'}</span>
          </div>
        ) : 'Submit Proof'}
      </button>
    </div>
  )
}

// ── Success screen ─────────────────────────────────────────────
function SuccessScreen({ result, onReset }) {
  const validated  = result?.ai_validated ?? false
  const confidence = result?.ai_confidence ?? 0
  const reason     = result?.ai_reason ?? ''
  const streak     = result?.current_streak ?? 0
  const multiplier = result?.multiplier ?? 1.0
  const yieldEarned = result?.yield_earned ?? 0

  return (
    <div className="stack gap-6" style={{ maxWidth: 480 }}>
      {/* Result card */}
      <div className="card" style={{
        border: '1px solid ' + (validated ? 'var(--green-dim)' : '#ff4d4d44'),
        background: validated ? '#0a1e0f' : '#1e0a0a',
        textAlign: 'center',
        padding: 'var(--space-8)',
      }}>
        <div style={{
          width: 72, height: 72,
          borderRadius: '50%',
          background: validated ? 'var(--green-glow)' : 'var(--red-dim)',
          border: '2px solid ' + (validated ? 'var(--green-core)' : 'var(--red-warn)'),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto var(--space-4)',
          fontSize: '1.6rem',
          animation: 'pulse-green 2s infinite',
        }}>
          {validated ? 'G' : 'X'}
        </div>

        <h3 style={{ marginBottom: 'var(--space-2)', color: validated ? 'var(--green-core)' : 'var(--red-warn)' }}>
          {validated ? 'Grass verified!' : 'Not verified'}
        </h3>

        {reason && (
          <p style={{
            fontSize: '0.85rem',
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-mono)',
            marginBottom: 'var(--space-4)',
            lineHeight: 1.6,
          }}>
            {reason}
          </p>
        )}

        {/* Confidence bar */}
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 'var(--space-1)' }}>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {'AI confidence'}
            </span>
            <span style={{ fontSize: '0.7rem', color: 'var(--green-core)', fontFamily: 'var(--font-mono)' }}>
              {(confidence * 100).toFixed(0)}{'%'}
            </span>
          </div>
          <div style={{ height: 6, background: 'var(--bg-overlay)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: (confidence * 100) + '%',
              background: validated ? 'var(--green-core)' : 'var(--red-warn)',
              borderRadius: 'var(--radius-full)',
              transition: 'width 1s ease',
            }} />
          </div>
        </div>

        {/* Stats row */}
        {validated && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 'var(--space-3)',
            paddingTop: 'var(--space-4)',
            borderTop: '1px solid var(--border-subtle)',
          }}>
            {[
              { label: 'Streak',     value: streak + 'd',              color: 'var(--green-core)' },
              { label: 'Multiplier', value: multiplier.toFixed(1) + 'x', color: 'var(--amber)' },
              { label: 'Yield',      value: yieldEarned > 0 ? '+' + yieldEarned.toFixed(4) : '--', color: 'var(--gold)' },
            ].map(s => (
              <div key={s.label}>
                <div className="stat-label">{s.label}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: s.color, fontSize: '1rem' }}>
                  {s.value}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="row gap-3" style={{ flexWrap: 'wrap' }}>
        <Link to="/dashboard" className="btn btn--primary">
          {'Go to Dashboard'}
        </Link>
        <button className="btn btn--ghost" onClick={onReset}>
          {'Submit Another'}
        </button>
        <Link to="/leaderboard" className="btn btn--ghost">
          {'View Leaderboard'}
        </Link>
      </div>
    </div>
  )
}

// ── Not connected ──────────────────────────────────────────────
function NotConnected() {
  return (
    <div className="center" style={{
      minHeight: 'calc(100dvh - var(--nav-height))',
      flexDirection: 'column',
      gap: 'var(--space-6)',
      textAlign: 'center',
      padding: 'var(--space-8)',
    }}>
      <h2>{'Connect your wallet'}</h2>
      <p style={{ maxWidth: 340 }}>
        {'You need a Starknet wallet to submit grass proofs.'}
      </p>
      <Link to="/" className="btn btn--primary btn--lg">
        {'Connect Wallet'}
      </Link>
    </div>
  )
}

// ── Main Proof page ────────────────────────────────────────────
export default function Proof() {
  const { isConnected } = useWallet()
  const {
    photo,
    photoPreview,
    location,
    status,
    error,
    result,
    hasPhoto,
    hasLocation,
    isLocating,
    isBusy,
    isSuccess,
    getLocation,
    capturePhoto,
    handleFileChange,
    clearPhoto,
    uploadProof,
    reset,
    fileInputRef,
  } = useProof()

  if (!isConnected) return <NotConnected />

  if (isSuccess && result) {
    return (
      <main className="page">
        <div className="container" style={{ padding: 'var(--space-8) var(--space-6)' }}>
          <SuccessScreen result={result} onReset={reset} />
        </div>
      </main>
    )
  }

  const step1Done   = hasLocation
  const step2Done   = hasPhoto
  const step1Active = !step1Done
  const step2Active = step1Done && !step2Done
  const step3Active = step1Done && step2Done

  return (
    <main className="page">
      <div className="container" style={{ padding: 'var(--space-8) var(--space-6)' }}>

        {/* Header */}
        <div style={{ marginBottom: 'var(--space-8)', maxWidth: 560 }}>
          <div className="stat-label" style={{ marginBottom: 'var(--space-1)' }}>
            {'Daily Proof'}
          </div>
          <h2>{'Touch Grass'}</h2>
          <p style={{ marginTop: 'var(--space-2)' }}>
            {'Step outside, capture your location and a photo, then submit. Claude Vision AI will verify the grass in your photo and update your streak.'}
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 'var(--space-8)',
          alignItems: 'start',
        }}>

          {/* Left — step flow */}
          <div className="stack" style={{ gap: 0 }}>

            <StepRow n="1" label="Capture Location" done={step1Done} active={step1Active}>
              <GpsStep
                location={location}
                isLocating={isLocating}
                onGetLocation={getLocation}
              />
            </StepRow>

            <StepRow n="2" label="Take a Photo" done={step2Done} active={step2Active}>
              <CameraStep
                photoPreview={photoPreview}
                hasPhoto={hasPhoto}
                onCapture={capturePhoto}
                onClear={clearPhoto}
                fileInputRef={fileInputRef}
                onFileChange={handleFileChange}
              />
            </StepRow>

            <StepRow n="3" label="Submit Proof" done={false} active={step3Active}>
              <SubmitStep
                hasPhoto={hasPhoto}
                hasLocation={hasLocation}
                isBusy={isBusy}
                status={status}
                error={error}
                onSubmit={uploadProof}
              />
            </StepRow>

          </div>

          {/* Right — info panel */}
          <div className="stack gap-4">

            {/* Rules card */}
            <div className="card">
              <div style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                marginBottom: 'var(--space-4)',
                color: 'var(--text-primary)',
              }}>
                {'Proof Rules'}
              </div>
              <div className="stack gap-3">
                {[
                  { rule: 'Photo must clearly show grass, a lawn, field, or park.', ok: true },
                  { rule: 'Must be taken outdoors — indoor plants do not count.', ok: true },
                  { rule: 'One valid proof accepted per calendar day (UTC).', ok: true },
                  { rule: 'AI confidence must be above 70% to validate.', ok: true },
                  { rule: 'Edited, filtered, or AI-generated photos will be rejected.', ok: false },
                  { rule: 'Screenshots or photos of photos will be rejected.', ok: false },
                ].map((item, i) => (
                  <div key={i} className="row gap-2" style={{ alignItems: 'flex-start' }}>
                    <span style={{
                      color: item.ok ? 'var(--green-core)' : 'var(--red-warn)',
                      fontSize: '0.75rem',
                      marginTop: 2,
                      flexShrink: 0,
                    }}>
                      {item.ok ? 'v' : 'x'}
                    </span>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.78rem',
                      color: 'var(--text-muted)',
                      lineHeight: 1.5,
                    }}>
                      {item.rule}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Streak at risk warning */}
            <div style={{
              padding: 'var(--space-4)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
            }}>
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.72rem',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--text-muted)',
                marginBottom: 'var(--space-2)',
              }}>
                {'Streak reminder'}
              </div>
              <p style={{ fontSize: '0.8rem', lineHeight: 1.6 }}>
                {'Proofs must be submitted before midnight UTC each day. Missing a single day resets your streak to zero and your multiplier back to 1.0x.'}
              </p>
            </div>

            {/* AI info */}
            <div style={{
              padding: 'var(--space-4)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
            }}>
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.72rem',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--text-muted)',
                marginBottom: 'var(--space-2)',
              }}>
                {'Powered by Claude Vision'}
              </div>
              <p style={{ fontSize: '0.8rem', lineHeight: 1.6 }}>
                {'Your photo is analyzed by Anthropic\'s Claude Vision AI to detect the presence of real outdoor grass. The AI returns a confidence score and a one-sentence reason for its decision.'}
              </p>
            </div>

          </div>
        </div>
      </div>
    </main>
  )
}
