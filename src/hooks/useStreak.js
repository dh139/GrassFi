/**
 * useStreak — loads and subscribes to the current user's streak.
 *
 * Exposes:
 *   currentStreak   → integer days
 *   longestStreak   → integer days
 *   multiplier      → 1.0 | 1.5 | 2.0 | 3.0
 *   lastProofDate   → 'YYYY-MM-DD' string or null
 *   provedToday     → boolean
 *   streakAtRisk    → boolean (proved yesterday but not today)
 *   loading         → boolean
 *   error           → string or null
 *   refresh()       → manually re-fetch
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { useWallet } from '@/hooks/useWallet.js'
import { streaksTable, subscribeToTable } from '@/lib/supabase.js'

export function useStreak() {
  const { address, isConnected, dbUser } = useWallet()

  const [currentStreak, setCurrentStreak] = useState(0)
  const [longestStreak, setLongestStreak] = useState(0)
  const [multiplier,    setMultiplier]    = useState(1.0)
  const [lastProofDate, setLastProofDate] = useState(null)
  const [loading,       setLoading]       = useState(false)
  const [error,         setError]         = useState(null)

  const channelRef = useRef(null)

  // ── Fetch streak from DB ──────────────────────────────────────
  const fetchStreak = useCallback(async () => {
    if (!dbUser?.id) return

    setLoading(true)
    setError(null)

    try {
      const { data, error: dbErr } = await streaksTable()
        .select('current_streak, longest_streak, multiplier, last_proof_date')
        .eq('user_id', dbUser.id)
        .maybeSingle()

      if (dbErr) throw dbErr

      if (data) {
        setCurrentStreak(data.current_streak  ?? 0)
        setLongestStreak(data.longest_streak  ?? 0)
        setMultiplier(   data.multiplier      ?? 1.0)
        setLastProofDate(data.last_proof_date ?? null)
      } else {
        // No streak row yet — user has never submitted a proof
        setCurrentStreak(0)
        setLongestStreak(0)
        setMultiplier(1.0)
        setLastProofDate(null)
      }
    } catch (err) {
      setError(err?.message ?? 'Failed to load streak')
    } finally {
      setLoading(false)
    }
  }, [dbUser?.id])

  // ── Initial fetch ─────────────────────────────────────────────
  useEffect(() => {
    if (isConnected && dbUser?.id) {
      fetchStreak()
    } else {
      // Reset on disconnect
      setCurrentStreak(0)
      setLongestStreak(0)
      setMultiplier(1.0)
      setLastProofDate(null)
    }
  }, [isConnected, dbUser?.id, fetchStreak])

  // ── Realtime subscription ─────────────────────────────────────
  useEffect(() => {
    if (!dbUser?.id) return

    // Subscribe to changes on streaks table for this user
    const channel = subscribeToTable(
      'streak-' + dbUser.id,
      'streaks',
      (payload) => {
        const row = payload.new
        if (!row || row.user_id !== dbUser.id) return

        setCurrentStreak(row.current_streak  ?? 0)
        setLongestStreak(row.longest_streak  ?? 0)
        setMultiplier(   row.multiplier      ?? 1.0)
        setLastProofDate(row.last_proof_date ?? null)
      }
    )

    channelRef.current = channel

    return () => {
      if (channelRef.current) {
        channelRef.current.unsubscribe()
      }
    }
  }, [dbUser?.id])

  // ── Derived state ─────────────────────────────────────────────
  const todayUtc = new Date().toISOString().split('T')[0]

  const yesterdayUtc = (() => {
    const d = new Date()
    d.setUTCDate(d.getUTCDate() - 1)
    return d.toISOString().split('T')[0]
  })()

  const provedToday  = lastProofDate === todayUtc
  const streakAtRisk = !provedToday && lastProofDate === yesterdayUtc && currentStreak > 0

  // Label for current multiplier tier
  const multiplierLabel = multiplier >= 3.0 ? 'Diamond'
    : multiplier >= 2.0 ? 'Gold'
    : multiplier >= 1.5 ? 'Silver'
    : 'Base'

  // How many days until next multiplier tier
  const daysToNextTier = currentStreak < 3  ? 3  - currentStreak
    : currentStreak < 7  ? 7  - currentStreak
    : currentStreak < 30 ? 30 - currentStreak
    : 0

  const nextMultiplier = currentStreak < 3  ? 1.5
    : currentStreak < 7  ? 2.0
    : currentStreak < 30 ? 3.0
    : null

  return {
    currentStreak,
    longestStreak,
    multiplier,
    lastProofDate,
    loading,
    error,
    // Derived
    provedToday,
    streakAtRisk,
    multiplierLabel,
    daysToNextTier,
    nextMultiplier,
    todayUtc,
    // Actions
    refresh: fetchStreak,
  }
}