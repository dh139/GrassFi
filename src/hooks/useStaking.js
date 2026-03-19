/**
 * useStaking — Starknet staking operations via Starkzap SDK
 *
 * Exposes:
 *   stake(amount)      → submit stake tx
 *   unstake(amount)    → submit unstake tx
 *   stakedBalance      → current staked STRK
 *   walletBalance      → wallet STRK balance
 *   pendingYield       → unclaimed yield
 *   apy                → current base APY
 *   loading / error    → tx state
 *   txHash             → last tx hash
 */

import { useState, useEffect, useCallback } from 'react'
import { useWallet } from '@/hooks/useWallet.js'
import { provider } from '@/lib/starkzap.js'
import { usersTable } from '@/lib/supabase.js'

// GrassFi vault contract address (Starknet mainnet)
// Replace with your deployed contract address
const VAULT_ADDRESS = '0x0000000000000000000000000000000000000000'

// STRK token contract address (official Starknet mainnet)
const STRK_ADDRESS = '0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d'

// Base APY from the vault (will be read from contract in production)
const BASE_APY = 8.4

export function useStaking() {
  const { address, account, isConnected } = useWallet()

  const [stakedBalance, setStakedBalance]   = useState(0)
  const [walletBalance, setWalletBalance]   = useState(0)
  const [pendingYield,  setPendingYield]    = useState(0)
  const [apy,           setApy]             = useState(BASE_APY)
  const [loading,       setLoading]         = useState(false)
  const [fetching,      setFetching]        = useState(false)
  const [error,         setError]           = useState(null)
  const [txHash,        setTxHash]          = useState(null)
  const [txStatus,      setTxStatus]        = useState(null) // 'pending'|'success'|'failed'

  // ── Fetch balances ───────────────────────────────────────────
  const fetchBalances = useCallback(async () => {
    if (!address || !isConnected) return
    setFetching(true)
    try {
      // In production: call contract view functions
      // For now we read from Supabase user row for staked amount
      // and use a mock wallet balance
      const { data } = await usersTable()
        .select('total_yield_earned')
        .eq('wallet_address', address)
        .single()

      if (data) {
        setPendingYield(Number(data.total_yield_earned) ?? 0)
      }

      // TODO: replace with real contract calls when vault is deployed
      // const stakedCall = await provider.callContract({
      //   contractAddress: VAULT_ADDRESS,
      //   entrypoint: 'get_staked_balance',
      //   calldata: [address],
      // })
      // setStakedBalance(uint256.uint256ToBN(stakedCall[0]).toNumber() / 1e18)

      setStakedBalance(0)
      setWalletBalance(0)
      setApy(BASE_APY)
    } catch (err) {
      console.error('[useStaking] fetchBalances failed:', err)
    } finally {
      setFetching(false)
    }
  }, [address, isConnected])

  useEffect(() => {
    fetchBalances()
  }, [fetchBalances])

  // ── Stake ────────────────────────────────────────────────────
  const stake = useCallback(async (amountFloat) => {
    if (!account) throw new Error('No wallet connected')
    if (!amountFloat || amountFloat <= 0) throw new Error('Invalid amount')

    setLoading(true)
    setError(null)
    setTxHash(null)
    setTxStatus('pending')

    try {
      const amountWei = BigInt(Math.floor(amountFloat * 1e18)).toString()

      // 1. Approve STRK spend
      const approveTx = await account.execute({
        contractAddress: STRK_ADDRESS,
        entrypoint: 'approve',
        calldata: [VAULT_ADDRESS, amountWei, '0'],
      })
      await provider.waitForTransaction(approveTx.transaction_hash)

      // 2. Stake into vault
      const stakeTx = await account.execute({
        contractAddress: VAULT_ADDRESS,
        entrypoint: 'stake',
        calldata: [amountWei, '0'],
      })
      await provider.waitForTransaction(stakeTx.transaction_hash)

      setTxHash(stakeTx.transaction_hash)
      setTxStatus('success')
      await fetchBalances()
      return stakeTx.transaction_hash

    } catch (err) {
      const msg = err?.message ?? 'Stake transaction failed'
      setError(msg)
      setTxStatus('failed')
      throw err
    } finally {
      setLoading(false)
    }
  }, [account, fetchBalances])

  // ── Unstake ──────────────────────────────────────────────────
  const unstake = useCallback(async (amountFloat) => {
    if (!account) throw new Error('No wallet connected')
    if (!amountFloat || amountFloat <= 0) throw new Error('Invalid amount')

    setLoading(true)
    setError(null)
    setTxHash(null)
    setTxStatus('pending')

    try {
      const amountWei = BigInt(Math.floor(amountFloat * 1e18)).toString()

      const tx = await account.execute({
        contractAddress: VAULT_ADDRESS,
        entrypoint: 'unstake',
        calldata: [amountWei, '0'],
      })
      await provider.waitForTransaction(tx.transaction_hash)

      setTxHash(tx.transaction_hash)
      setTxStatus('success')
      await fetchBalances()
      return tx.transaction_hash

    } catch (err) {
      const msg = err?.message ?? 'Unstake transaction failed'
      setError(msg)
      setTxStatus('failed')
      throw err
    } finally {
      setLoading(false)
    }
  }, [account, fetchBalances])

  // ── Claim yield ──────────────────────────────────────────────
  const claimYield = useCallback(async () => {
    if (!account) throw new Error('No wallet connected')

    setLoading(true)
    setError(null)
    setTxStatus('pending')

    try {
      const tx = await account.execute({
        contractAddress: VAULT_ADDRESS,
        entrypoint: 'claim_yield',
        calldata: [],
      })
      await provider.waitForTransaction(tx.transaction_hash)

      setTxHash(tx.transaction_hash)
      setTxStatus('success')
      await fetchBalances()
      return tx.transaction_hash

    } catch (err) {
      const msg = err?.message ?? 'Claim failed'
      setError(msg)
      setTxStatus('failed')
      throw err
    } finally {
      setLoading(false)
    }
  }, [account, fetchBalances])

  const clearTx = useCallback(() => {
    setTxHash(null)
    setTxStatus(null)
    setError(null)
  }, [])

  return {
    // Balances
    stakedBalance,
    walletBalance,
    pendingYield,
    apy,
    // Actions
    stake,
    unstake,
    claimYield,
    refresh: fetchBalances,
    clearTx,
    // State
    loading,
    fetching,
    error,
    txHash,
    txStatus,
  }
}