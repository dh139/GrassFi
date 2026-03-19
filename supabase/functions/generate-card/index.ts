/**
 * generate-card — Supabase Edge Function
 *
 * Generates a shareable OG image card for a proof.
 * Returns an SVG rendered as a data URL (no canvas needed in Deno).
 *
 * POST body: { proof_id: string }
 * Returns:   { image_url: string, svg: string }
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

function getMultiplierColor(m: number): string {
  if (m >= 3.0) return '#d4af37'
  if (m >= 2.0) return '#3ddc6e'
  if (m >= 1.5) return '#f5a623'
  return '#8aab92'
}

function formatAddress(addr: string): string {
  if (!addr) return 'anon'
  return addr.slice(0, 10) + '...' + addr.slice(-6)
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

function buildSvg(data: {
  validated:   boolean
  confidence:  number
  reason:      string
  walletDisplay: string
  currentStreak: number
  multiplier:  number
  submittedAt: string
  lat:         number | null
  lng:         number | null
  proofId:     string
}): string {
  const {
    validated, confidence, reason, walletDisplay,
    currentStreak, multiplier, submittedAt, lat, lng, proofId,
  } = data

  const accentColor   = validated ? '#3ddc6e' : '#ff4d4d'
  const multColor     = getMultiplierColor(multiplier)
  const confidencePct = Math.round(confidence * 100)
  const confBarWidth  = Math.round(460 * confidence)

  const gpsText = lat && lng
    ? lat.toFixed(4) + ', ' + lng.toFixed(4)
    : 'GPS not available'

  const truncReason = reason.length > 90
    ? reason.slice(0, 87) + '...'
    : reason

  return `<svg width="600" height="340" viewBox="0 0 600 340" xmlns="http://www.w3.org/2000/svg" font-family="monospace">
  <!-- Background -->
  <rect width="600" height="340" fill="#070f09"/>
  <rect width="600" height="340" fill="url(#bg-grad)"/>

  <!-- Grid pattern -->
  <defs>
    <linearGradient id="bg-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%"   stop-color="#0a1a0e"/>
      <stop offset="50%"  stop-color="#0d2416"/>
      <stop offset="100%" stop-color="#071509"/>
    </linearGradient>
    <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
      <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#1a2e1e" stroke-width="0.5"/>
    </pattern>
    <linearGradient id="accent-line" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%"   stop-color="transparent"/>
      <stop offset="50%"  stop-color="${accentColor}"/>
      <stop offset="100%" stop-color="transparent"/>
    </linearGradient>
  </defs>

  <rect width="600" height="340" fill="url(#grid)" opacity="0.4"/>

  <!-- Top accent line -->
  <rect x="0" y="0" width="600" height="3" fill="url(#accent-line)"/>

  <!-- Logo -->
  <text x="28" y="44" font-size="18" font-weight="800" fill="${accentColor}" letter-spacing="-0.5">GrassFi</text>
  <text x="28" y="60" font-size="10" fill="#4a6b52" letter-spacing="2">PROOF OF PRESENCE</text>

  <!-- Validated badge -->
  <rect x="470" y="22" width="${validated ? 102 : 98}" height="26" rx="13" fill="${accentColor}22" stroke="${accentColor}44" stroke-width="1"/>
  <circle cx="486" cy="35" r="4" fill="${accentColor}"/>
  <text x="496" y="40" font-size="10" fill="${accentColor}" font-weight="600" letter-spacing="1">${validated ? 'VERIFIED' : 'REJECTED'}</text>

  <!-- Divider -->
  <line x1="28" y1="72" x2="572" y2="72" stroke="#1a2e1e" stroke-width="1"/>

  <!-- Wallet label + value -->
  <text x="28" y="96" font-size="9" fill="#4a6b52" letter-spacing="2">WALLET</text>
  <text x="28" y="113" font-size="13" fill="#e8f5ec" font-weight="600">${walletDisplay}</text>

  <!-- Streak -->
  <text x="28" y="145" font-size="9" fill="#4a6b52" letter-spacing="2">STREAK</text>
  <text x="28" y="175" font-size="36" fill="#3ddc6e" font-weight="800" font-family="sans-serif">${currentStreak}</text>
  <text x="${28 + (currentStreak.toString().length * 22)}" y="175" font-size="14" fill="#4a6b52">d</text>

  <!-- Multiplier -->
  <text x="140" y="145" font-size="9" fill="#4a6b52" letter-spacing="2">MULTIPLIER</text>
  <text x="140" y="175" font-size="36" fill="${multColor}" font-weight="800" font-family="sans-serif">${multiplier.toFixed(1)}</text>
  <text x="${140 + (multiplier.toFixed(1).length * 22)}" y="175" font-size="14" fill="#4a6b52">x</text>

  <!-- Date -->
  <text x="280" y="145" font-size="9" fill="#4a6b52" letter-spacing="2">DATE</text>
  <text x="280" y="163" font-size="13" fill="#8aab92">${submittedAt}</text>

  <!-- GPS -->
  <text x="280" y="188" font-size="9" fill="#4a6b52" letter-spacing="2">GPS</text>
  <text x="280" y="203" font-size="10" fill="#4a6b52">${gpsText}</text>

  <!-- Divider 2 -->
  <line x1="28" y1="220" x2="572" y2="220" stroke="#1a2e1e" stroke-width="1"/>

  <!-- AI reason -->
  <text x="28" y="240" font-size="9" fill="#4a6b52" letter-spacing="2">CLAUDE VISION</text>
  <text x="28" y="257" font-size="11" fill="#8aab92" font-style="italic">"${truncReason}"</text>

  <!-- Confidence bar -->
  <text x="28" y="285" font-size="9" fill="#4a6b52" letter-spacing="2">AI CONFIDENCE</text>
  <text x="555" y="285" font-size="9" fill="${accentColor}" text-anchor="end">${confidencePct}%</text>
  <rect x="28" y="292" width="460" height="5" rx="2.5" fill="#122016"/>
  <rect x="28" y="292" width="${confBarWidth}" height="5" rx="2.5" fill="${accentColor}"/>

  <!-- Footer -->
  <text x="28" y="328" font-size="9" fill="#2a4430" letter-spacing="1">ID: ${proofId.slice(0, 16)}...</text>
  <text x="572" y="328" font-size="9" fill="#2a4430" text-anchor="end">grassfi.xyz</text>
</svg>`
}

Deno.serve(async (req: Request) => {
  const corsResult = handleCors(req)
  if (corsResult) return corsResult

  try {
    let body: { proof_id?: string }
    try {
      body = await req.json()
    } catch {
      return errorResponse('Invalid JSON body', 400)
    }

    const { proof_id } = body
    if (!proof_id) return errorResponse('proof_id is required', 400)

    const db = getAdminClient()

    // ── Fetch proof + user + streak ────────────────────────────
    const { data: proof, error: proofErr } = await db
      .from('proofs')
      .select('*')
      .eq('id', proof_id)
      .single()

    if (proofErr || !proof) {
      return errorResponse('Proof not found', 404)
    }

    const { data: user } = await db
      .from('users')
      .select('wallet_address, stark_name')
      .eq('id', proof.user_id)
      .single()

    const { data: streak } = await db
      .from('streaks')
      .select('current_streak, multiplier')
      .eq('user_id', proof.user_id)
      .maybeSingle()

    // ── Build SVG ──────────────────────────────────────────────
    const walletDisplay = user?.stark_name
      || formatAddress(user?.wallet_address ?? '')

    const svg = buildSvg({
      validated:     proof.ai_validated ?? false,
      confidence:    proof.ai_confidence ?? 0,
      reason:        proof.ai_reason ?? '',
      walletDisplay,
      currentStreak: streak?.current_streak ?? 0,
      multiplier:    streak?.multiplier ?? 1.0,
      submittedAt:   formatDate(proof.submitted_at),
      lat:           proof.lat ?? null,
      lng:           proof.lng ?? null,
      proofId:       proof_id,
    })

    // ── Encode SVG as data URL ─────────────────────────────────
    const base64Svg  = btoa(unescape(encodeURIComponent(svg)))
    const dataUrl    = 'data:image/svg+xml;base64,' + base64Svg

    return jsonResponse({
      image_url: dataUrl,
      svg,
      proof_id,
    })

  } catch (err) {
    console.error('[generate-card] Error:', err)
    return errorResponse('Internal server error: ' + String(err), 500)
  }
})