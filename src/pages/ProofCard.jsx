import { useState, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase.js'
import ProofCardWidget from '@/components/ProofCardWidget.jsx'

function formatAddress(addr) {
  if (!addr) return 'anon'
  return addr.slice(0, 8) + '...' + addr.slice(-6)
}

function buildShareText(proof, user, streak) {
  const name = user && user.stark_name
    ? user.stark_name
    : formatAddress(user && user.wallet_address ? user.wallet_address : '')
  const days = streak && streak.current_streak ? streak.current_streak : 0
  const mult = streak && streak.multiplier ? streak.multiplier : 1.0
  return 'I touched grass today and verified it on-chain with GrassFi! '
    + days + ' day streak at ' + mult.toFixed(1) + 'x multiplier. '
    + 'Proof: ' + window.location.href
    + ' #GrassFi #TouchGrass #Starknet'
}

function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore
    }
  }

  return (
    <button
      className={copied ? 'btn btn--ghost btn--sm' : 'btn btn--outline btn--sm'}
      onClick={handleCopy}
    >
      {copied ? 'Copied!' : label}
    </button>
  )
}

function CardSkeleton() {
  return (
    <div style={{
      width: 480,
      maxWidth: '100%',
      background: 'var(--bg-surface)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 16,
      padding: 24,
      display: 'flex',
      flexDirection: 'column',
      gap: 16,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div className="skeleton" style={{ height: 20, width: 80 }} />
        <div className="skeleton" style={{ height: 20, width: 80 }} />
      </div>
      <div style={{ display: 'flex', gap: 14 }}>
        <div className="skeleton" style={{ width: 110, height: 110, borderRadius: 12, flexShrink: 0 }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="skeleton" style={{ height: 12, width: '80%' }} />
          <div className="skeleton" style={{ height: 28, width: '50%' }} />
          <div className="skeleton" style={{ height: 12, width: '60%' }} />
        </div>
      </div>
      <div className="skeleton" style={{ height: 56 }} />
      <div className="skeleton" style={{ height: 8 }} />
    </div>
  )
}

function NotFound() {
  return (
    <div className="center" style={{
      minHeight: 'calc(100dvh - var(--nav-height))',
      flexDirection: 'column',
      gap: 'var(--space-6)',
      textAlign: 'center',
      padding: 'var(--space-8)',
    }}>
      <div style={{
        width: 72,
        height: 72,
        borderRadius: 'var(--radius-xl)',
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-mid)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-display)',
        fontWeight: 800,
        color: 'var(--text-muted)',
        fontSize: '1.4rem',
      }}>
        {'?'}
      </div>
      <div>
        <h3 style={{ marginBottom: 'var(--space-2)' }}>{'Proof not found'}</h3>
        <p style={{ maxWidth: 340, margin: '0 auto' }}>
          {'This proof card does not exist or has been removed.'}
        </p>
      </div>
      <Link to="/" className="btn btn--primary">{'Go Home'}</Link>
    </div>
  )
}

export default function ProofCard() {
  const { id } = useParams()

  const [proof,      setProof]      = useState(null)
  const [user,       setUser]       = useState(null)
  const [streak,     setStreak]     = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [notFound,   setNotFound]   = useState(false)
  const [genLoading, setGenLoading] = useState(false)
  const [genUrl,     setGenUrl]     = useState(null)
  const [genError,   setGenError]   = useState(null)
  const [shareMsg,   setShareMsg]   = useState(null)

  const cardRef = useRef(null)

  useEffect(() => {
    if (!id) {
      setNotFound(true)
      setLoading(false)
      return
    }

    async function load() {
      setLoading(true)
      try {
        const { data: proofData, error: proofErr } = await supabase
          .from('proofs')
          .select('*')
          .eq('id', id)
          .single()

        if (proofErr || !proofData) {
          setNotFound(true)
          return
        }
        setProof(proofData)

        const { data: userData } = await supabase
          .from('users')
          .select('id, wallet_address, stark_name, total_yield_earned')
          .eq('id', proofData.user_id)
          .single()
        setUser(userData)

        const { data: streakData } = await supabase
          .from('streaks')
          .select('current_streak, longest_streak, multiplier')
          .eq('user_id', proofData.user_id)
          .maybeSingle()
        setStreak(streakData)

      } catch (err) {
        console.error('[ProofCard] load failed:', err)
        setNotFound(true)
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [id])

  const handleGenerateCard = async () => {
    setGenLoading(true)
    setGenError(null)
    try {
      const url    = import.meta.env.VITE_SUPABASE_URL + '/functions/v1/generate-card'
      const apiKey = import.meta.env.VITE_SUPABASE_ANON_KEY

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': 'Bearer ' + apiKey,
          'apikey':        apiKey,
        },
        body: JSON.stringify({ proof_id: id }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Generation failed')
      setGenUrl(data.image_url || null)
    } catch (err) {
      setGenError(err && err.message ? err.message : 'Failed to generate card image')
    } finally {
      setGenLoading(false)
    }
  }
  const handleShare = async () => {
    const text = buildShareText(proof, user, streak)
    if (navigator.share) {
      try {
        await navigator.share({ title: 'My GrassFi Proof', text, url: window.location.href })
      } catch {
        // cancelled
      }
    } else {
      try {
        await navigator.clipboard.writeText(text)
        setShareMsg('Share text copied to clipboard!')
        setTimeout(() => setShareMsg(null), 3000)
      } catch {
        // ignore
      }
    }
  }

  if (loading) {
    return (
      <main className="page">
        <div className="container" style={{ padding: 'var(--space-8) var(--space-6)' }}>
          <div className="center" style={{ minHeight: '60vh' }}>
            <CardSkeleton />
          </div>
        </div>
      </main>
    )
  }

  if (notFound) return <NotFound />

  const shareUrl  = window.location.href
  const shareText = buildShareText(proof, user, streak)

  const metaItems = [
    {
      label: 'Proof ID',
      value: id ? id.slice(0, 8) + '...' + id.slice(-8) : '--',
      mono:  true,
    },
    {
      label: 'Submitted',
      value: proof && proof.submitted_at
        ? new Date(proof.submitted_at).toLocaleString()
        : '--',
    },
    {
      label: 'AI Validated',
      value: proof && proof.ai_validated ? 'Yes' : 'No',
      color: proof && proof.ai_validated ? 'var(--green-core)' : 'var(--red-warn)',
    },
    {
      label: 'Confidence',
      value: proof && proof.ai_confidence != null
        ? (proof.ai_confidence * 100).toFixed(1) + '%'
        : '--',
    },
    {
      label: 'Yield Earned',
      value: proof && proof.yield_earned != null
        ? Number(proof.yield_earned).toFixed(6) + ' STRK'
        : '--',
      color: 'var(--green-core)',
    },
    {
      label: 'GPS',
      value: proof && proof.lat && proof.lng
        ? proof.lat.toFixed(6) + ', ' + proof.lng.toFixed(6)
        : '--',
      mono: true,
    },
  ]

  return (
    <main className="page">
      <div className="container" style={{ padding: 'var(--space-8) var(--space-6)' }}>

        {/* Header */}
        <div style={{ marginBottom: 'var(--space-8)' }}>
          <div className="stat-label" style={{ marginBottom: 'var(--space-1)' }}>
            {'Proof Card'}
          </div>
          <h2>{'Grass Verified'}</h2>
          <p style={{ marginTop: 'var(--space-2)', maxWidth: 480 }}>
            {'This is an on-chain verified proof of grass presence, submitted to GrassFi and validated by Claude Vision AI.'}
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 'var(--space-8)',
          alignItems: 'start',
        }}>

          {/* Left — card display */}
          <div ref={cardRef} className="stack gap-4">
            <ProofCardWidget
              proof={proof}
              user={user}
              streak={streak}
              compact={false}
            />

            {genUrl && (
  <div className="stack gap-2">
    <div style={{
      fontFamily: 'var(--font-mono)',
      fontSize: '0.72rem',
      color: 'var(--text-muted)',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
    }}>
      {'Generated OG Image'}
    </div>
    <img
      src={genUrl}
      alt="Generated proof card"
      style={{
        width: '100%',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-mid)',
      }}
    />
    <a
      href={genUrl}
      download={`grassfi-proof-${id}.png`}
      className="btn btn--outline btn--sm"
      style={{ alignSelf: 'flex-start' }}
    >
      Download Image
    </a>
  </div>
)}
          </div>

          {/* Right — actions + meta */}
          <div className="stack gap-4">

            {/* Share card */}
            <div className="card">
              <div style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '1rem',
                marginBottom: 'var(--space-4)',
                color: 'var(--text-primary)',
              }}>
                {'Share Your Proof'}
              </div>

              {shareMsg && (
                <div className="toast toast--success" style={{ marginBottom: 'var(--space-3)' }}>
                  <span>{'v'}</span>
                  <span>{shareMsg}</span>
                </div>
              )}

              {genError && (
                <div className="toast toast--error" style={{ marginBottom: 'var(--space-3)' }}>
                  <span>{'!'}</span>
                  <span>{genError}</span>
                </div>
              )}

              <div className="stack gap-3">
                <button
                  className="btn btn--primary"
                  onClick={handleShare}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  {'Share Proof'}
                </button>

                <CopyButton text={shareUrl}  label="Copy Link" />
                <CopyButton text={shareText} label="Copy Tweet Text" />

                <button
                  className="btn btn--ghost"
                  onClick={handleGenerateCard}
                  disabled={genLoading}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  {genLoading ? (
                    <div className="row gap-2">
                      <div className="spinner" style={{ width: 14, height: 14 }} />
                      <span>{'Generating image...'}</span>
                    </div>
                  ) : genUrl ? 'Regenerate Image' : 'Generate Shareable Image'}
                </button>
              </div>
            </div>

            {/* Proof metadata */}
            <div className="card">
              <div style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '1rem',
                marginBottom: 'var(--space-4)',
                color: 'var(--text-primary)',
              }}>
                {'Proof Details'}
              </div>
              <div className="stack gap-3">
                {metaItems.map(item => (
                  <div key={item.label} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    paddingBottom: 'var(--space-3)',
                    borderBottom: '1px solid var(--border-subtle)',
                    gap: 'var(--space-4)',
                  }}>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.75rem',
                      color: 'var(--text-muted)',
                      flexShrink: 0,
                    }}>
                      {item.label}
                    </span>
                    <span style={{
                      fontFamily: item.mono ? 'var(--font-mono)' : 'var(--font-display)',
                      fontSize: '0.82rem',
                      color: item.color || 'var(--text-primary)',
                      fontWeight: item.mono ? 400 : 600,
                      textAlign: 'right',
                    }}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Navigation */}
            <div className="row gap-3" style={{ flexWrap: 'wrap' }}>
              <Link to="/dashboard" className="btn btn--outline btn--sm">
                {'Dashboard'}
              </Link>
              <Link to="/proof" className="btn btn--ghost btn--sm">
                {'Submit Another'}
              </Link>
              <Link to="/leaderboard" className="btn btn--ghost btn--sm">
                {'Leaderboard'}
              </Link>
            </div>

          </div>
        </div>
      </div>
    </main>
  )
}