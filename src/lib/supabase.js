import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    '[GrassFi] Missing Supabase env vars.\n' +
    'Copy .env.example → .env and fill in VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
  realtime: {
    params: { eventsPerSecond: 10 },
  },
})

export const usersTable      = () => supabase.from('users')
export const proofsTable     = () => supabase.from('proofs')
export const streaksTable    = () => supabase.from('streaks')
export const gangStakesTable = () => supabase.from('gang_stakes')
export const heatmapTable    = () => supabase.from('heatmap_points')
export const leaderboardView = () => supabase.from('leaderboard')

const PROOF_BUCKET = 'proof-photos'

export async function uploadProofPhoto(walletAddress, file) {
  const ext = file.type === 'image/png' ? 'png' : 'jpg'
  const path = `${walletAddress}/${Date.now()}.${ext}`
  const { error } = await supabase.storage
    .from(PROOF_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false })
  if (error) return { error }
  const { data } = supabase.storage.from(PROOF_BUCKET).getPublicUrl(path)
  return { url: data.publicUrl, path }
}

export function getProofPhotoUrl(path) {
  const { data } = supabase.storage.from(PROOF_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

export async function callEdgeFunction(fnName, body = {}) {
  const url    = import.meta.env.VITE_SUPABASE_URL + '/functions/v1/' + fnName
  const apiKey = import.meta.env.VITE_SUPABASE_ANON_KEY

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': 'Bearer ' + apiKey,
      'apikey':        apiKey,
    },
    body: JSON.stringify(body),
  })

  const data = await res.json()

  if (!res.ok) {
    throw new Error(data.error || data.message || 'Edge function error ' + res.status)
  }

  return data
}

export function subscribeToTable(channelName, table, callback) {
  return supabase
    .channel(channelName)
    .on('postgres_changes', { event: '*', schema: 'public', table }, callback)
    .subscribe()
}