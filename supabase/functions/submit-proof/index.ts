import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function getAdminClient() {
  return createClient(
    Deno.env.get('SUPABASE_URL'),
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
    { auth: { persistSession: false } }
  )
}

const BASE_YIELD = 0.001

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const json = (data, status = 200) => new Response(
    JSON.stringify(data),
    { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )

  try {
    // ── Parse body ───────────────────────────────────────────────
    let body
    try {
      body = await req.json()
    } catch {
      return json({ error: 'Invalid JSON body' }, 400)
    }

    const { photo_url, lat, lng, wallet_address } = body

    // ── Validate inputs ──────────────────────────────────────────
    if (!photo_url || typeof photo_url !== 'string') {
      return json({ error: 'photo_url is required' }, 400)
    }
    if (lat == null || lng == null) {
      return json({ error: 'lat and lng are required' }, 400)
    }
    if (!wallet_address || typeof wallet_address !== 'string') {
      return json({ error: 'wallet_address is required in request body' }, 400)
    }

    const addr = wallet_address.toLowerCase().trim()
    const db   = getAdminClient()

    // ── Find or create user ──────────────────────────────────────
    const { data: user, error: userErr } = await db
      .from('users')
      .upsert(
        { wallet_address: addr },
        { onConflict: 'wallet_address', ignoreDuplicates: false }
      )
      .select('id, wallet_address, total_yield_earned')
      .single()

    if (userErr || !user) {
      return json({
        error: 'Failed to find or create user: ' + (userErr ? userErr.message : 'unknown')
      }, 500)
    }

    // ── Check already proved today (UTC) ─────────────────────────
    const todayUtc = new Date().toISOString().split('T')[0]

    const { data: existing } = await db
      .from('proofs')
      .select('id')
      .eq('user_id', user.id)
      .eq('ai_validated', true)
      .gte('submitted_at', todayUtc + 'T00:00:00Z')
      .lte('submitted_at', todayUtc + 'T23:59:59Z')
      .maybeSingle()

    if (existing) {
      return json({
        error: 'You have already submitted a valid proof today. Come back tomorrow!'
      }, 409)
    }

    // ── Call validate-grass ──────────────────────────────────────
    let aiValidated  = false
    let aiConfidence = 0
    let aiReason     = 'Validation pending'

    try {
      const supabaseUrl = Deno.env.get('SUPABASE_URL')
      const anonKey     = Deno.env.get('SUPABASE_ANON_KEY')

      const validateRes = await fetch(
        supabaseUrl + '/functions/v1/validate-grass',
        {
          method: 'POST',
          headers: {
            'Content-Type':  'application/json',
            'Authorization': 'Bearer ' + anonKey,
          },
          body: JSON.stringify({ photo_url }),
        }
      )

      if (validateRes.ok) {
        const v      = await validateRes.json()
        aiValidated  = v.validated  ?? false
        aiConfidence = v.confidence ?? 0
        aiReason     = v.reason     ?? ''
      } else {
        const errText = await validateRes.text()
        aiReason = 'AI validation error ' + validateRes.status + ': ' + errText
        console.error('[submit-proof] validate-grass error:', aiReason)
      }
    } catch (aiErr) {
      aiReason = 'AI validation exception: ' + String(aiErr)
      console.error('[submit-proof] validate-grass exception:', aiErr)
    }

    // ── Get current streak for yield calculation ─────────────────
    const { data: currentStreakRow } = await db
      .from('streaks')
      .select('current_streak, multiplier')
      .eq('user_id', user.id)
      .maybeSingle()

    const preMultiplier = currentStreakRow
      ? (currentStreakRow.multiplier ?? 1.0)
      : 1.0

    const yieldEarned = aiValidated ? BASE_YIELD * preMultiplier : 0

    // ── Save proof row ───────────────────────────────────────────
    const { data: proof, error: proofErr } = await db
      .from('proofs')
      .insert({
        user_id:       user.id,
        photo_url,
        lat,
        lng,
        ai_validated:  aiValidated,
        ai_confidence: aiConfidence,
        ai_reason:     aiReason,
        yield_earned:  yieldEarned,
      })
      .select()
      .single()

    if (proofErr || !proof) {
      return json({
        error: 'Failed to save proof: ' + (proofErr ? proofErr.message : 'unknown')
      }, 500)
    }

    // ── Upsert streak if validated ───────────────────────────────
    let streakResult = {
      current_streak: currentStreakRow ? (currentStreakRow.current_streak ?? 0) : 0,
      longest_streak: 0,
      multiplier:     preMultiplier,
      was_reset:      false,
    }

    if (aiValidated) {
      const { data: streakData, error: streakErr } = await db
        .rpc('upsert_streak', {
          p_user_id:    user.id,
          p_proof_date: todayUtc,
        })
        .single()

      if (streakErr) {
        console.error('[submit-proof] upsert_streak error:', streakErr.message)
      } else if (streakData) {
        streakResult = streakData
      }

      // Update total yield on user row
      const currentTotal = Number(user.total_yield_earned) || 0
      await db
        .from('users')
        .update({ total_yield_earned: currentTotal + yieldEarned })
        .eq('id', user.id)
    }

    // ── Insert anonymised heatmap point ──────────────────────────
    await db.from('heatmap_points').insert({ lat, lng })

    // ── Return full result ───────────────────────────────────────
    return json({
      proof_id:       proof.id,
      photo_url,
      submitted_at:   proof.submitted_at,
      ai_validated:   aiValidated,
      ai_confidence:  aiConfidence,
      ai_reason:      aiReason,
      yield_earned:   yieldEarned,
      current_streak: streakResult.current_streak,
      longest_streak: streakResult.longest_streak,
      multiplier:     streakResult.multiplier,
      was_reset:      streakResult.was_reset,
    })

  } catch (err) {
    console.error('[submit-proof] Unexpected error:', err)
    return json({ error: 'Internal server error: ' + String(err) }, 500)
  }
})
