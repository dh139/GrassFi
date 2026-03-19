import { useState, useRef, useCallback, useEffect } from 'react'
import { useWallet } from '@/hooks/useWallet.js'
import { uploadProofPhoto, callEdgeFunction, proofsTable } from '@/lib/supabase.js'

export function useProof() {
  const { address: contextAddress, isConnected, dbUser } = useWallet()

  // Fall back to localStorage if context address not yet populated
  const address = contextAddress || localStorage.getItem('grassfi:wallet') || ''

  // ── Submission state ──────────────────────────────────────────
  const [photo,        setPhoto]        = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [location,     setLocation]     = useState(null)
  const [status,       setStatus]       = useState('idle')
  const [error,        setError]        = useState(null)
  const [result,       setResult]       = useState(null)

  // ── History state ─────────────────────────────────────────────
  const [proofHistory,   setProofHistory]   = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError,   setHistoryError]   = useState(null)

  const fileInputRef = useRef(null)

  // ── Fetch proof history ───────────────────────────────────────
  const fetchHistory = useCallback(async () => {
    if (!dbUser?.id) return

    setHistoryLoading(true)
    setHistoryError(null)

    try {
      const { data, error: dbErr } = await proofsTable()
        .select('id, photo_url, lat, lng, ai_validated, ai_confidence, ai_reason, yield_earned, submitted_at')
        .eq('user_id', dbUser.id)
        .order('submitted_at', { ascending: false })
        .limit(20)

      if (dbErr) throw dbErr
      setProofHistory(data ?? [])
    } catch (err) {
      setHistoryError(err && err.message ? err.message : 'Failed to load proof history')
    } finally {
      setHistoryLoading(false)
    }
  }, [dbUser?.id])

  // ── Auto fetch history on mount ───────────────────────────────
  useEffect(() => {
    if (isConnected && dbUser?.id) {
      fetchHistory()
    } else {
      setProofHistory([])
    }
  }, [isConnected, dbUser?.id, fetchHistory])

  // ── Derived: today's proof ────────────────────────────────────
  const todayUtc = new Date().toISOString().split('T')[0]
  const todaysProof = proofHistory.find(p => {
    const proofDate = new Date(p.submitted_at).toISOString().split('T')[0]
    return proofDate === todayUtc && p.ai_validated === true
  }) ?? null

  // ── Get GPS location ──────────────────────────────────────────
  const getLocation = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser.'))
        return
      }

      setStatus('locating')
      setError(null)

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = {
            lat:      pos.coords.latitude,
            lng:      pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          }
          setLocation(loc)
          setStatus('idle')
          resolve(loc)
        },
        (err) => {
          const messages = {
            1: 'Location permission denied. Please allow location access.',
            2: 'Location unavailable. Try again outside.',
            3: 'Location request timed out. Try again.',
          }
          const msg = messages[err.code] || 'Failed to get location.'
          setError(msg)
          setStatus('error')
          reject(new Error(msg))
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      )
    })
  }, [])

  // ── Open camera / file picker ─────────────────────────────────
  const capturePhoto = useCallback(() => {
    if (fileInputRef.current) fileInputRef.current.click()
  }, [])

  // ── Handle file selected ──────────────────────────────────────
  const handleFileChange = useCallback((e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/heic']
    if (!allowed.includes(file.type)) {
      setError('Please select a JPEG, PNG, WEBP, or HEIC image.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5MB.')
      return
    }

    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhoto(file)
    setPhotoPreview(URL.createObjectURL(file))
    setError(null)
    setResult(null)
    e.target.value = ''
  }, [photoPreview])

  // ── Clear photo ───────────────────────────────────────────────
  const clearPhoto = useCallback(() => {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhoto(null)
    setPhotoPreview(null)
    setError(null)
    setResult(null)
    setStatus('idle')
  }, [photoPreview])

  // ── Upload + submit proof ─────────────────────────────────────
  const uploadProof = useCallback(async () => {
    // Get most up to date address at call time
    const currentAddress = contextAddress || localStorage.getItem('grassfi:wallet') || ''

    console.log('[useProof] uploadProof called')
    console.log('[useProof] contextAddress:', contextAddress)
    console.log('[useProof] currentAddress:', currentAddress)
    console.log('[useProof] isConnected:', isConnected)
    console.log('[useProof] photo:', photo ? photo.name : null)
    console.log('[useProof] location:', location)

    if (!currentAddress) {
      throw new Error('Wallet address not found. Please disconnect and reconnect your wallet.')
    }
    if (!photo) throw new Error('No photo selected')
    if (!location) throw new Error('Location not captured')

    setStatus('uploading')
    setError(null)

    try {
      // 1. Upload photo to Supabase Storage
      const { url, error: uploadError } = await uploadProofPhoto(currentAddress, photo)
      if (uploadError) throw uploadError

      console.log('[useProof] uploaded photo URL:', url)
      setStatus('validating')

      // 2. Build payload
      const payload = {
        photo_url:      url,
        lat:            Number(location.lat),
        lng:            Number(location.lng),
        wallet_address: currentAddress,
      }

      console.log('[useProof] sending payload:', JSON.stringify(payload))

      // 3. Call submit-proof edge function
      const data = await callEdgeFunction('submit-proof', payload)

      console.log('[useProof] edge function response:', data)

      if (data && data.error) {
        throw new Error(data.error)
      }

      setResult(data)
      setStatus('success')
      await fetchHistory()
      return data

    } catch (err) {
      const msg = err && err.message ? err.message : 'Proof submission failed.'
      console.error('[useProof] error:', msg)
      setError(msg)
      setStatus('error')
      throw err
    }
  }, [contextAddress, isConnected, photo, location, fetchHistory])

  // ── Reset everything ──────────────────────────────────────────
  const reset = useCallback(() => {
    clearPhoto()
    setLocation(null)
    setStatus('idle')
    setError(null)
    setResult(null)
  }, [clearPhoto])

  return {
    // Submission
    photo,
    photoPreview,
    location,
    status,
    error,
    result,
    hasPhoto:     !!photo,
    hasLocation:  !!location,
    isLocating:   status === 'locating',
    isUploading:  status === 'uploading',
    isValidating: status === 'validating',
    isSuccess:    status === 'success',
    isError:      status === 'error',
    isBusy:       ['locating', 'uploading', 'validating'].includes(status),
    // History
    proofHistory,
    todaysProof,
    historyLoading,
    historyError,
    fetchHistory,
    // Actions
    getLocation,
    capturePhoto,
    handleFileChange,
    clearPhoto,
    uploadProof,
    reset,
    fileInputRef,
  }
}