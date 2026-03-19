/**
 * useWallet — primary hook for wallet state throughout the app.
 *
 * Usage:
 *   const { address, isConnected, connect, disconnect, displayName } = useWallet()
 */
export { useWalletContext as useWallet } from '@/context/WalletContext.jsx'