import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import {
  connectWallet,
  disconnectWallet,
  reconnectWallet,
  resolveStarkName,
  normalizeAddress,
} from '@/lib/starkzap.js'
import { supabase, usersTable } from '@/lib/supabase.js'

const WalletContext = createContext(null)

export function WalletProvider({ children }) {
  const [address,     setAddress]     = useState(
    () => localStorage.getItem('grassfi:wallet') || null
  )
  const [account,     setAccount]     = useState(null)
  const [starkName,   setStarkName]   = useState(null)
  const [walletMeta,  setWalletMeta]  = useState(null)
  const [dbUser,      setDbUser]      = useState(null)
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState(null)
  const [initialized, setInitialized] = useState(false)
  const restoredRef = useRef(false)

  // ── Restore session on mount ───────────────────────────────────
  useEffect(() => {
    // Prevent double-run in React Strict Mode
    if (restoredRef.current) return
    restoredRef.current = true

    const saved = localStorage.getItem('grassfi:wallet')
    

    if (!saved) {
      setInitialized(true)
      return
    }

    const restore = async () => {
      try {
        const addr = normalizeAddress(saved)

        // Fetch DB user
        const { data: userData } = await usersTable()
          .select('*')
          .eq('wallet_address', addr)
          .maybeSingle()

        if (userData) {
          setDbUser(userData)
          if (userData.stark_name) setStarkName(userData.stark_name)
        } else {
          const { data: newUser } = await usersTable()
            .upsert(
              { wallet_address: addr },
              { onConflict: 'wallet_address' }
            )
            .select()
            .single()
          if (newUser) setDbUser(newUser)
        }

        // Try silent reconnect non-blocking
        reconnectWallet().then(wallet => {
          if (wallet) {
            setAccount(wallet.account)
            setWalletMeta({
              walletId:   wallet.walletId,
              walletName: wallet.walletName,
              icon:       wallet.icon,
            })
          }
        }).catch(() => {})

      } catch (err) {
        console.error('[WalletContext] restore error:', err)
      } finally {
        setInitialized(true)
      }
    }

    restore()
  }, [])

  // ── Connect ────────────────────────────────────────────────────
  const handleConnect = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const wallet = await connectWallet()
      const addr   = wallet.address

      localStorage.setItem('grassfi:wallet', addr)
      console.log('[WalletContext] connected, saved:', addr)

      setAddress(addr)
      setAccount(wallet.account)
      setWalletMeta({
        walletId:   wallet.walletId,
        walletName: wallet.walletName,
        icon:       wallet.icon,
      })

      resolveStarkName(addr)
        .then(n => { if (n) setStarkName(n) })
        .catch(() => {})

      const { data: user } = await usersTable()
        .upsert(
          { wallet_address: normalizeAddress(addr) },
          { onConflict: 'wallet_address' }
        )
        .select()
        .single()
      if (user) setDbUser(user)

      return wallet
    } catch (err) {
      const msg = err && err.message ? err.message : 'Failed to connect'
      setError(msg)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // ── Disconnect ─────────────────────────────────────────────────
  const handleDisconnect = useCallback(async () => {
    setLoading(true)
    try {
      await disconnectWallet()
      await supabase.auth.signOut()
    } catch {}
    finally {
      localStorage.removeItem('grassfi:wallet')
      console.log('[WalletContext] disconnected, cleared localStorage')
      setAddress(null)
      setAccount(null)
      setStarkName(null)
      setWalletMeta(null)
      setDbUser(null)
      setLoading(false)
    }
  }, [])

  const isConnected = !!address
  const displayName = starkName
    || (address ? address.slice(0, 8) + '...' + address.slice(-6) : null)

  return (
    <WalletContext.Provider value={{
      address,
      account,
      starkName,
      walletMeta,
      dbUser,
      loading,
      error,
      initialized,
      isConnected,
      connect:     handleConnect,
      disconnect:  handleDisconnect,
      displayName,
    }}>
      {children}
    </WalletContext.Provider>
  )
}

export function useWalletContext() {
  const ctx = useContext(WalletContext)
  if (!ctx) throw new Error('useWalletContext must be used inside WalletProvider')
  return ctx
}