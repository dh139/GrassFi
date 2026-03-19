/**
 * resolve-gang — Supabase Edge Function
 *
 * Checks whether a gang stake should be resolved based on
 * the target user's current streak vs their target streak days.
 *
 * Logic:
 *   - If target's current_streak >= target_streak_days → staker wins
 *   - If target's streak was reset (last_proof_date gap > 1 day) → target wins
 *   - If neither condition yet → returns unresolved status
 *
 * POST body: { stake_id: string }
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'

function getAdminClient() {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } }
  )
}

Deno.serve(async (req: Request) => {
  const corsResult = handleCors(req)
  if (corsResult) return corsResult

  try {
    // ── Parse body ─────────────────────────────────────────────
    let body: { stake_id?: string }
    try {
      body = await req.json()
    } catch {
      return errorResponse('Invalid JSON body', 400)
    }

    const { stake_id } = body
    if (!stake_id) return errorResponse('stake_id is required', 400)

    const db = getAdminClient()

    // ── Fetch stake with target streak ─────────────────────────
    const { data: stake, error: stakeErr } = await db
      .from('gang_stakes')
      .select('*, target:target_id(id, wallet_address), staker:staker_id(id, wallet_address)')
      .eq('id', stake_id)
      .single()

    if (stakeErr || !stake) {
      return errorResponse('Stake not found', 404)
    }

    if (stake.resolved) {
      return jsonResponse({
        already_resolved: true,
        staker_won:       stake.staker_won,
        message:          'This bet has already been resolved.',
      })
    }

    // ── Fetch target streak ────────────────────────────────────
    const { data: streakRow } = await db
      .from('streaks')
      .select('current_streak, longest_streak, last_proof_date')
      .eq('user_id', stake.target_id)
      .maybeSingle()

    const currentStreak   = streakRow?.current_streak  ?? 0
    const lastProofDate   = streakRow?.last_proof_date ?? null

    // ── Check if streak was broken ─────────────────────────────
    let streakBroken = false
    if (lastProofDate) {
      const last     = new Date(lastProofDate)
      const today    = new Date()
      const diffDays = Math.floor(
        (today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)
      )
      // If last proof was more than 1 day ago and streak was progressing
      if (diffDays > 1 && currentStreak === 0) {
        streakBroken = true
      }
    }

    // ── Determine outcome ──────────────────────────────────────
    const targetHit    = currentStreak  >= stake.target_streak_days
    const targetFailed = streakBroken

    if (!targetHit && !targetFailed) {
      return jsonResponse({
        resolved:       false,
        current_streak: currentStreak,
        target_streak:  stake.target_streak_days,
        message:        'Bet is still active. Target is at ' + currentStreak + ' / ' + stake.target_streak_days + ' days.',
      })
    }

    const stakerWon = targetHit

    // ── Update stake as resolved ───────────────────────────────
    const { error: updateErr } = await db
      .from('gang_stakes')
      .update({
        resolved:   true,
        staker_won: stakerWon,
      })
      .eq('id', stake_id)

    if (updateErr) {
      return errorResponse('Failed to resolve stake: ' + updateErr.message, 500)
    }

    // ── Return result ──────────────────────────────────────────
    return jsonResponse({
      resolved:       true,
      staker_won:     stakerWon,
      current_streak: currentStreak,
      target_streak:  stake.target_streak_days,
      message:        stakerWon
        ? 'Target hit ' + currentStreak + ' days — staker wins!'
        : 'Streak was broken at ' + currentStreak + ' days — target wins!',
    })

  } catch (err) {
    console.error('[resolve-gang] Error:', err)
    return errorResponse('Internal server error: ' + String(err), 500)
  }
})