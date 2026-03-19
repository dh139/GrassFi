import { connect, disconnect } from 'get-starknet'
import { RpcProvider, constants } from 'starknet'

const RPC_URL = 'https://starknet-mainnet.public.blastapi.io'

export const provider = new RpcProvider({ nodeUrl: RPC_URL })

/**
 * Connect wallet — handles ArgentX, Braavos, Ready Wallet.
 */
export async function connectWallet() {
  const starknetWallet = await connect({
    modalMode:  'alwaysAsk',
    modalTheme: 'dark',
    dappName:   'GrassFi',
    resultType: 'wallet',
  })

  if (!starknetWallet) {
    throw new Error('No wallet selected.')
  }

  let enabled = false
  let attempts = 0
  while (!enabled && attempts < 3) {
    try {
      await starknetWallet.enable({ starknetVersion: 'v5' })
      enabled = true
    } catch (err) {
      attempts++
      if (attempts >= 3) throw err
      await new Promise(r => setTimeout(r, 500))
    }
  }

  await new Promise(r => setTimeout(r, 800))

  const rawAddress =
    starknetWallet.selectedAddress ||
    starknetWallet.account?.address ||
    null

  if (!rawAddress) {
    throw new Error(
      'Wallet opened but no address returned. Please approve the connection and try again.'
    )
  }

  const address = normalizeAddress(rawAddress)

  // Save directly here as safety net
  localStorage.setItem('grassfi:wallet', address)
  console.log('[starkzap] connected and saved address:', address)

  return {
    address,
    account:    starknetWallet.account,
    provider:   starknetWallet.provider ?? provider,
    walletId:   starknetWallet.id   ?? 'unknown',
    walletName: starknetWallet.name ?? 'Wallet',
    icon:       starknetWallet.icon ?? null,
  }
}

/**
 * Disconnect wallet.
 */
export async function disconnectWallet() {
  try {
    await disconnect({ clearLastWallet: true })
  } catch {
    // ignore disconnect errors
  }
}

/**
 * Silent reconnect on page load — no modal shown.
 */
export async function reconnectWallet() {
  try {
    const starknetWallet = await connect({
      modalMode:  'neverAsk',
      modalTheme: 'dark',
      dappName:   'GrassFi',
      resultType: 'wallet',
    })

    if (!starknetWallet) return null

    await starknetWallet.enable({ starknetVersion: 'v5' })

    // Short wait for async state
    await new Promise(r => setTimeout(r, 400))

    const rawAddress =
      starknetWallet.selectedAddress ||
      starknetWallet.account?.address ||
      null

    if (!rawAddress) return null

    return {
      address:    normalizeAddress(rawAddress),
      account:    starknetWallet.account,
      provider:   starknetWallet.provider ?? provider,
      walletId:   starknetWallet.id   ?? 'unknown',
      walletName: starknetWallet.name ?? 'Wallet',
      icon:       starknetWallet.icon ?? null,
    }
  } catch {
    return null
  }
}

/**
 * Resolve .stark name — never throws.
 */
export async function resolveStarkName(address) {
  try {
    const { getStarkName } = await import('starknet')
    const name = await getStarkName(provider, address)
    return name ?? null
  } catch {
    return null
  }
}

/**
 * Sign a typed message.
 */
export async function signMessage(account, message) {
  if (!account) throw new Error('No account connected')
  return await account.signMessage(buildMessageHash(message))
}

/**
 * Format address to 0x1234...abcd
 */
export function formatAddress(address, chars = 6) {
  if (!address) return ''
  const clean = normalizeAddress(address)
  return clean.slice(0, chars + 2) + '...' + clean.slice(-chars)
}

/**
 * Normalize to lowercase 0x-prefixed hex.
 */
export function normalizeAddress(address) {
  if (!address) return ''
  const hex = String(address).toLowerCase()
  return hex.startsWith('0x') ? hex : '0x' + hex
}

function buildMessageHash(message) {
  return {
    types: {
      StarkNetDomain: [
        { name: 'name',    type: 'felt' },
        { name: 'version', type: 'felt' },
        { name: 'chainId', type: 'felt' },
      ],
      Message: [{ name: 'message', type: 'felt' }],
    },
    primaryType: 'Message',
    domain: {
      name:    'GrassFi',
      version: '1',
      chainId: constants.StarknetChainId.SN_MAIN,
    },
    message: { message },
  }
}

export function hasWalletExtension() {
  return typeof window !== 'undefined' && !!window.starknet
}