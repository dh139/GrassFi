/**
 * useLeaderboard — realtime leaderboard + heatmap
 *
 * Step 14 additions:
 *   - liveEvents      → recent proof submissions for live feed
 *   - onlineCount     → number of active connections (presence)
 *   - lastUpdated     → timestamp of last realtime event
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { useWallet } from '@/hooks/useWallet.js'
import { supabase, leaderboardView, heatmapTable } from '@/lib/supabase.js'

const MAX_LIVE_EVENTS = 12

export function useLeaderboard() {
  const { address } = useWallet()

  const [leaders,       setLeaders]       = useState([])
  const [heatmapPoints, setHeatmapPoints] = useState([])
  const [userRank,      setUserRank]      = useState(null)
  const [loading,       setLoading]       = useState(false)
  const [error,         setError]         = useState(null)
  const [liveEvents,    setLiveEvents]    = useState([])
  const [lastUpdated,   setLastUpdated]   = useState(null)
  const [onlineCount,   setOnlineCount]   = useState(0)

  const streakChannelRef  = useRef(null)
  const proofChannelRef   = useRef(null)
  const heatmapChannelRef = useRef(null)
  const presenceChannelRef = useRef(null)
  const refreshTimer      = useRef(null)

  // ── Fetch leaderboard ─────────────────────────────────────────
  const fetchLeaderboard = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data, error: dbErr } = await leaderboardView()
        .select('*')
        .order('rank', { ascending: true })
        .limit(100)

      if (dbErr) throw dbErr
      setLeaders(data ?? [])
      setLastUpdated(new Date())

      if (address && data) {
        const mine = data.find(r =>
          r.wallet_address && r.wallet_address.toLowerCase() === address.toLowerCase()
        )
        setUserRank(mine ? mine.rank : null)
      }
    } catch (err) {
      setError(err && err.message ? err.message : 'Failed to load leaderboard')
    } finally {
      setLoading(false)
    }
  }, [address])

  // ── Fetch heatmap ─────────────────────────────────────────────
  const fetchHeatmap = useCallback(async () => {
    try {
      const { data, error: dbErr } = await heatmapTable()
        .select('lat, lng')
        .order('created_at', { ascending: false })
        .limit(2000)

      if (dbErr) throw dbErr
      setHeatmapPoints(data ?? [])
    } catch (err) {
      console.error('[useLeaderboard] heatmap fetch failed:', err)
    }
  }, [])

  // ── Initial load ──────────────────────────────────────────────
  useEffect(() => {
    fetchLeaderboard()
    fetchHeatmap()
  }, [fetchLeaderboard, fetchHeatmap])

  // ── Debounced leaderboard refresh ─────────────────────────────
  const scheduleRefresh = useCallback(() => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current)
    refreshTimer.current = setTimeout(() => {
      fetchLeaderboard()
    }, 800)
  }, [fetchLeaderboard])

  // ── Realtime: streak changes → refresh leaderboard ────────────
  useEffect(() => {
    const channel = supabase
      .channel('leaderboard-streaks-rt')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'streaks' },
        (payload) => {
          setLastUpdated(new Date())
          scheduleRefresh()
        }
      )
      .subscribe()

    streakChannelRef.current = channel
    return () => {
      channel.unsubscribe()
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
    }
  }, [scheduleRefresh])

  // ── Realtime: new proofs → live event feed ─────────────────────
  useEffect(() => {
    const channel = supabase
      .channel('proofs-live-feed')
      .on(
        'postgres_changes',
        {
          event:  'INSERT',
          schema: 'public',
          table:  'proofs',
          filter: 'ai_validated=eq.true',
        },
        async (payload) => {
          const proof = payload.new
          if (!proof) return

          // Fetch the user who submitted
          let displayName = 'anon'
          try {
            const { data: userData } = await supabase
              .from('users')
              .select('wallet_address, stark_name')
              .eq('id', proof.user_id)
              .single()

            if (userData) {
              displayName = userData.stark_name
                || (userData.wallet_address
                  ? userData.wallet_address.slice(0, 8) + '...'
                  : 'anon')
            }
          } catch {
            // ignore
          }

          const event = {
            id:          proof.id,
            displayName,
            lat:         proof.lat,
            lng:         proof.lng,
            yieldEarned: proof.yield_earned,
            timestamp:   new Date(),
          }

          setLiveEvents(prev => [event, ...prev].slice(0, MAX_LIVE_EVENTS))
          setLastUpdated(new Date())
        }
      )
      .subscribe()

    proofChannelRef.current = channel
    return () => { channel.unsubscribe() }
  }, [])

  // ── Realtime: heatmap points → add pin live ────────────────────
  useEffect(() => {
    const channel = supabase
      .channel('heatmap-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'heatmap_points' },
        (payload) => {
          const point = payload.new
          if (point && point.lat && point.lng) {
            setHeatmapPoints(prev => [
              { lat: point.lat, lng: point.lng },
              ...prev.slice(0, 1999),
            ])
          }
        }
      )
      .subscribe()

    heatmapChannelRef.current = channel
    return () => { channel.unsubscribe() }
  }, [])

  // ── Presence: count active viewers ────────────────────────────
  useEffect(() => {
    const channel = supabase.channel('leaderboard-presence', {
      config: { presence: { key: 'viewer' } },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        const count = Object.keys(state).length
        setOnlineCount(count)
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ online_at: new Date().toISOString() })
        }
      })

    presenceChannelRef.current = channel
    return () => { channel.unsubscribe() }
  }, [])

  return {
    leaders,
    heatmapPoints,
    userRank,
    loading,
    error,
    liveEvents,
    lastUpdated,
    onlineCount,
    refresh: () => { fetchLeaderboard(); fetchHeatmap() },
  }
}