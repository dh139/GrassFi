import { Routes, Route, Navigate } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import Navbar from '@/components/Navbar.jsx'
import { useWallet } from '@/hooks/useWallet.js'

const Landing     = lazy(() => import('@/pages/Landing.jsx'))
const Dashboard   = lazy(() => import('@/pages/Dashboard.jsx'))
const Stake       = lazy(() => import('@/pages/Stake.jsx'))
const Proof       = lazy(() => import('@/pages/Proof.jsx'))
const Leaderboard = lazy(() => import('@/pages/Leaderboard.jsx'))
const GrassGang   = lazy(() => import('@/pages/GrassGang.jsx'))
const ProofCard   = lazy(() => import('@/pages/ProofCard.jsx'))

function PageLoader() {
  return (
    <div className="center" style={{
      minHeight: '100dvh',
      flexDirection: 'column',
      gap: 'var(--space-4)',
    }}>
      <div className="spinner" style={{ width: 32, height: 32 }} />
      <span style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '0.8rem',
        color: 'var(--text-muted)',
      }}>
        {'loading...'}
      </span>
    </div>
  )
}

function SessionLoader() {
  return (
    <>
      <Navbar />
      <div className="center" style={{
        minHeight: 'calc(100dvh - var(--nav-height))',
        flexDirection: 'column',
        gap: 'var(--space-4)',
        paddingTop: 'var(--nav-height)',
      }}>
        <div className="spinner" style={{ width: 28, height: 28 }} />
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
        }}>
          {'restoring session...'}
        </span>
      </div>
    </>
  )
}

export default function App() {
  const { initialized } = useWallet()

  // Block ALL page rendering until wallet session is fully restored
  // This prevents NotConnected flash on every refresh
  if (!initialized) {
    return <SessionLoader />
  }

  return (
    <>
      <Navbar />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/"            element={<Landing />} />
          <Route path="/dashboard"   element={<Dashboard />} />
          <Route path="/stake"       element={<Stake />} />
          <Route path="/proof"       element={<Proof />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/gang"        element={<GrassGang />} />
          <Route path="/card/:id"    element={<ProofCard />} />
          <Route path="*"            element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}
