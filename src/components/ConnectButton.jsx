import { useWallet } from '@/hooks/useWallet.js'

export default function ConnectButton({ size, variant }) {
  size    = size    || 'md'
  variant = variant || 'primary'

  const { isConnected, connect, disconnect, displayName, walletMeta, loading, error } = useWallet()

  const handleConnect = async () => {
    try {
      await connect()
    } catch (err) {
      console.error('[ConnectButton] connect error:', err)
    }
  }

  if (loading) {
    return (
      <button
        className={'btn btn--ghost btn--' + size}
        disabled
        style={{ minWidth: 160 }}
      >
        <div className="spinner" style={{ width: 16, height: 16 }} />
        <span style={{ marginLeft: 8 }}>{'Connecting...'}</span>
      </button>
    )
  }

  if (isConnected) {
    return (
      <div className="row gap-2">
        {/* Wallet identity pill */}
        <div className="row gap-2" style={{
          background:   'var(--bg-raised)',
          border:       '1px solid var(--border-mid)',
          borderRadius: 'var(--radius-md)',
          padding:      '6px 12px',
          fontSize:     '0.82rem',
          fontFamily:   'var(--font-mono)',
        }}>
          {walletMeta && walletMeta.icon && (
            <img
              src={walletMeta.icon}
              alt={walletMeta.walletName || 'wallet'}
              style={{ width: 16, height: 16, borderRadius: 4 }}
            />
          )}
          <span style={{ color: 'var(--green-core)' }}>
            {displayName || 'Connected'}
          </span>
        </div>

        {/* Disconnect button */}
        <button
          className="btn btn--ghost btn--sm"
          onClick={disconnect}
          title="Disconnect wallet"
        >
          {'x'}
        </button>
      </div>
    )
  }

  return (
    <div className="stack gap-2">
      <button
        className={'btn btn--' + variant + ' btn--' + size}
        onClick={handleConnect}
        style={{ minWidth: 160 }}
      >
        <span style={{ marginRight: 6 }}>{'>'}</span>
        {'Connect Wallet'}
      </button>

      {/* Show error below button if connection failed */}
      {error && (
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize:   '0.72rem',
          color:      'var(--red-warn)',
          maxWidth:   240,
          lineHeight: 1.4,
        }}>
          {error}
        </div>
      )}
    </div>
  )
}