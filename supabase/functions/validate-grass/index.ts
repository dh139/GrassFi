/**
 * validate-grass — Supabase Edge Function (MOCK VERSION)
 *
 * Returns a mock AI validation response without calling Claude.
 * Swap MOCK_MODE to false and uncomment the real Claude block
 * when you are ready to use a real ANTHROPIC_API_KEY.
 *
 * POST body: { photo_url: string }
 * Returns:   { validated: boolean, confidence: number, reason: string }
 */

import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'

// ── Set to false to use real Claude Vision API ─────────────────
const MOCK_MODE = true

// ── Mock responses pool — realistic Claude-style reasons ───────
const MOCK_PASS_RESPONSES = [
  { confidence: 0.97, reason: 'Image clearly shows a well-maintained outdoor lawn with healthy green grass under natural daylight.' },
  { confidence: 0.94, reason: 'Photo displays an outdoor grassy field with visible soil and natural lighting consistent with genuine outdoor capture.' },
  { confidence: 0.91, reason: 'Grass is prominently visible and appears to be real outdoor turf with natural texture and color variation.' },
  { confidence: 0.88, reason: 'The image shows outdoor grass in a park or garden setting with appropriate environmental context.' },
  { confidence: 0.85, reason: 'Real outdoor grass is clearly visible as the primary subject, with natural lighting and authentic texture.' },
]

const MOCK_FAIL_RESPONSES = [
  { confidence: 0.22, reason: 'No grass is visible in this image — the photo appears to show an indoor or built environment.' },
  { confidence: 0.31, reason: 'Image does not meet validation criteria — the primary subject does not appear to be outdoor grass.' },
  { confidence: 0.41, reason: 'Photo shows what may be a plant but lacks sufficient outdoor grass context to validate.' },
  { confidence: 0.15, reason: 'Unable to confirm the presence of real outdoor grass — the image quality or content does not meet requirements.' },
]

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResult = handleCors(req)
  if (corsResult) return corsResult

  try {
    // ── Parse request ──────────────────────────────────────────
    let body: { photo_url?: string }
    try {
      body = await req.json()
    } catch {
      return errorResponse('Invalid JSON body', 400)
    }

    const { photo_url } = body

    if (!photo_url || typeof photo_url !== 'string') {
      return errorResponse('photo_url is required', 400)
    }

    // ── MOCK MODE ──────────────────────────────────────────────
    if (MOCK_MODE) {
      // Simulate network delay (0.5 - 1.5s)
      const delay = 500 + Math.random() * 1000
      await new Promise(resolve => setTimeout(resolve, delay))

      // 80% pass rate in mock mode for easy development
      const passes = Math.random() < 0.80
      const mock   = passes
        ? pickRandom(MOCK_PASS_RESPONSES)
        : pickRandom(MOCK_FAIL_RESPONSES)

      console.log('[validate-grass] MOCK result:', passes ? 'PASS' : 'FAIL', mock.confidence)

      return jsonResponse({
        validated:  passes,
        confidence: mock.confidence,
        reason:     mock.reason,
        mock:       true,
      })
    }

    // ── REAL CLAUDE VISION (uncomment when ready) ──────────────
    /*
    const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'
    const CONFIDENCE_THRESHOLD = 0.70

    const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY')
    if (!anthropicKey) {
      return errorResponse('ANTHROPIC_API_KEY not configured', 500)
    }

    // Fetch image and convert to base64
    const imageRes = await fetch(photo_url)
    if (!imageRes.ok) {
      return errorResponse('Failed to fetch photo from URL', 400)
    }
    const contentType = imageRes.headers.get('content-type') ?? 'image/jpeg'
    let mediaType = 'image/jpeg'
    if (contentType.includes('png'))       mediaType = 'image/png'
    else if (contentType.includes('webp')) mediaType = 'image/webp'

    const arrayBuffer = await imageRes.arrayBuffer()
    const uint8       = new Uint8Array(arrayBuffer)
    let binary = ''
    const chunkSize = 8192
    for (let i = 0; i < uint8.length; i += chunkSize) {
      binary += String.fromCharCode(...uint8.subarray(i, i + chunkSize))
    }
    const imageBase64 = btoa(binary)

    const prompt = `You are a proof-of-presence validator for a DeFi protocol called GrassFi.
Your job is to determine whether the submitted photo shows real outdoor grass.
Respond ONLY with a JSON object:
{ "validated": true or false, "confidence": 0.0-1.0, "reason": "One sentence." }`

    const claudeRes = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type':      'application/json',
        'x-api-key':         anthropicKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model:      'claude-3-5-sonnet-20241022',
        max_tokens: 256,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: imageBase64 } },
            { type: 'text',  text: prompt },
          ],
        }],
      }),
    })

    const claudeData = await claudeRes.json()
    const rawText    = claudeData?.content?.[0]?.text ?? ''
    const cleaned    = rawText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const parsed     = JSON.parse(cleaned)

    if (parsed.confidence < CONFIDENCE_THRESHOLD) {
      parsed.validated = false
    }

    return jsonResponse({
      validated:  parsed.validated,
      confidence: parsed.confidence,
      reason:     parsed.reason,
    })
    */

    // Fallback if MOCK_MODE is off but real code is commented out
    return errorResponse('MOCK_MODE is off but real Claude code is commented out.', 501)

  } catch (err) {
    console.error('[validate-grass] Error:', err)
    return errorResponse('Internal server error: ' + String(err), 500)
  }
})