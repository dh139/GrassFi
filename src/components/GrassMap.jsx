import { useEffect, useRef, useState } from 'react'

export default function GrassMap({ points = [], liveEvents = [], height = '400px' }) {
  const containerRef = useRef(null)
  const mapRef       = useRef(null)
  const circlesRef   = useRef([])
  const markersRef   = useRef([])
  const [mapLoaded, setMapLoaded] = useState(false)
  const [mapError,  setMapError]  = useState(null)

  // ── Init map ──────────────────────────────────────────────────
useEffect(() => {
    if (!containerRef.current) return

    // If leaflet already marked this container, clean it up first
    const container = containerRef.current
    if (container._leaflet_id) {
      container._leaflet_id = null
    }

    // If we already have a map instance, remove it first
    if (mapRef.current) {
      try { mapRef.current.remove() } catch {}
      mapRef.current = null
    }

    let cancelled = false

    import('leaflet').then((leafletModule) => {
      if (cancelled) return
      if (!containerRef.current) return

      const L = leafletModule.default

      // Clear any leftover leaflet state on the container
      if (containerRef.current._leaflet_id) {
        containerRef.current._leaflet_id = null
      }

      delete L.Icon.Default.prototype._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      })

      const map = L.map(containerRef.current, {
        center:             [20, 0],
        zoom:               2,
        zoomControl:        true,
        attributionControl: false,
      })

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom:    19,
        subdomains: 'abcd',
      }).addTo(map)

      L.control.attribution({ prefix: false })
        .addAttribution('&copy; <a href="https://carto.com/">CARTO</a> &copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>')
        .addTo(map)

      mapRef.current = map
      setMapLoaded(true)
      plotCircles(L, map, points, circlesRef)

    }).catch(err => {
      if (!cancelled) setMapError('Failed to load map: ' + err.message)
    })

    return () => {
      cancelled = true
      if (mapRef.current) {
        try { mapRef.current.remove() } catch {}
        mapRef.current = null
      }
      if (containerRef.current) {
        containerRef.current._leaflet_id = null
      }
      circlesRef.current = []
      markersRef.current = []
      setMapLoaded(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Update circles when points change ─────────────────────────
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return
    import('leaflet').then(m => {
      const L = m.default
      circlesRef.current.forEach(c => { try { c.remove() } catch {} })
      circlesRef.current = []
      plotCircles(L, mapRef.current, points, circlesRef)
    }).catch(() => {})
  }, [points, mapLoaded])

  // ── Drop live pin ─────────────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return
    if (!liveEvents || liveEvents.length === 0) return

    const latest = liveEvents[0]
    if (!latest || !latest.lat || !latest.lng) return

    import('leaflet').then(m => {
      const L   = m.default
      const map = mapRef.current

      if (!document.getElementById('gf-map-anim')) {
        const s = document.createElement('style')
        s.id = 'gf-map-anim'
        s.textContent = '@keyframes gf-ping{0%{transform:scale(0.8);opacity:1}50%{transform:scale(1.6);opacity:0.5}100%{transform:scale(0.8);opacity:1}}'
        document.head.appendChild(s)
      }

      const icon = L.divIcon({
        className: '',
        html: '<div style="width:18px;height:18px;border-radius:50%;background:rgba(61,220,110,0.25);border:2px solid #3ddc6e;box-shadow:0 0 10px #3ddc6e;animation:gf-ping 1.5s infinite;"></div>',
        iconSize:   [18, 18],
        iconAnchor: [9, 9],
      })

      const popup = '<div style="background:#0d1a10;color:#e8f5ec;font-family:monospace;font-size:12px;padding:2px 0">'
        + '<div style="color:#3ddc6e;font-weight:700;margin-bottom:2px">' + (latest.displayName || 'anon') + '</div>'
        + '<div style="color:#4a6b52">just touched grass</div>'
        + (latest.yieldEarned > 0
          ? '<div style="color:#3ddc6e;margin-top:2px">+' + Number(latest.yieldEarned).toFixed(4) + ' STRK</div>'
          : '')
        + '</div>'

      const marker = L.marker([latest.lat, latest.lng], { icon })
        .addTo(map)
        .bindPopup(popup, { className: 'gf-popup' })
        .openPopup()

      markersRef.current.push(marker)
      map.flyTo([latest.lat, latest.lng], Math.max(map.getZoom(), 6), { duration: 1.5 })

      setTimeout(() => {
        try { marker.remove() } catch {}
        markersRef.current = markersRef.current.filter(mk => mk !== marker)
      }, 8000)

    }).catch(() => {})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapLoaded, liveEvents && liveEvents.length > 0 ? liveEvents[0].id : null])

  // ── Error state ───────────────────────────────────────────────
  if (mapError) {
    return (
      <div style={{
        height, background: 'var(--bg-raised)',
        border: '1px solid var(--border-mid)',
        borderRadius: 'var(--radius-lg)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: 'var(--space-4)', padding: 'var(--space-6)',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: '2rem' }}>{'M'}</div>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
          {'Map error'}
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)', maxWidth: 300 }}>
          {mapError}
        </div>
      </div>
    )
  }

  // ── Map ───────────────────────────────────────────────────────
  return (
    <div style={{
      position: 'relative', height,
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
      border: '1px solid var(--border-mid)',
    }}>
      {/* Popup + control styles */}
      <style>{`
        .gf-popup .leaflet-popup-content-wrapper {
          background: #0d1a10 !important;
          border: 1px solid #2d6b3a !important;
          border-radius: 8px !important;
          color: #e8f5ec !important;
          box-shadow: 0 4px 16px rgba(0,0,0,0.6) !important;
        }
        .gf-popup .leaflet-popup-tip { background: #0d1a10 !important; }
        .gf-popup .leaflet-popup-close-button { color: #4a6b52 !important; }
        .leaflet-control-zoom a {
          background: #0d1a10 !important;
          color: #3ddc6e !important;
          border-color: #2d6b3a !important;
        }
        .leaflet-control-zoom a:hover { background: #122016 !important; }
        .leaflet-control-attribution {
          background: rgba(7,15,9,0.85) !important;
          color: #4a6b52 !important;
          font-size: 10px !important;
        }
        .leaflet-control-attribution a { color: #3ddc6e !important; }
      `}</style>

      {/* Map container */}
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {/* Loading overlay */}
      {!mapLoaded && (
        <div style={{
          position: 'absolute', inset: 0,
          background: 'var(--bg-raised)',
          display: 'flex', alignItems: 'center',
          justifyContent: 'center', gap: 'var(--space-3)',
        }}>
          <div className="spinner" style={{ width: 24, height: 24 }} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {'Loading map...'}
          </span>
        </div>
      )}

      {/* Point count badge */}
      {mapLoaded && points.length > 0 && (
        <div style={{
          position: 'absolute', top: 12, left: 12, zIndex: 1000,
          background: 'rgba(7,15,9,0.9)',
          border: '1px solid var(--border-mid)',
          borderRadius: 'var(--radius-full)',
          padding: '4px 12px',
          fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
          color: 'var(--green-core)',
          display: 'flex', alignItems: 'center', gap: 6,
          pointerEvents: 'none',
        }}>
          <div style={{
            width: 6, height: 6, borderRadius: '50%',
            background: 'var(--green-core)',
            animation: 'pulse-green 2s infinite',
          }} />
          {points.length.toLocaleString() + ' proof locations'}
        </div>
      )}

      {/* Live event flash */}
      {mapLoaded && liveEvents && liveEvents.length > 0 && (
        <div style={{
          position: 'absolute', bottom: 12, left: 12, zIndex: 1000,
          background: 'rgba(7,15,9,0.9)',
          border: '1px solid var(--green-dim)',
          borderRadius: 'var(--radius-md)',
          padding: '6px 12px',
          fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
          animation: 'fadeIn 0.3s ease',
          maxWidth: 220, pointerEvents: 'none',
        }}>
          <div style={{ color: 'var(--green-core)', fontWeight: 700, marginBottom: 2 }}>
            {liveEvents[0].displayName || 'anon'}
          </div>
          <div style={{ color: 'var(--text-muted)' }}>{'just touched grass'}</div>
        </div>
      )}
    </div>
  )
}

// ── Plot green dot circles ─────────────────────────────────────
function plotCircles(L, map, points, circlesRef) {
  if (!points || points.length === 0) return

  points.forEach((p, i) => {
    if (p.lat == null || p.lng == null) return

    const opacity = i < 5 ? 0.6 : i < 20 ? 0.35 : 0.15

    const dot = L.circleMarker([p.lat, p.lng], {
      radius:      6,
      fillColor:   '#3ddc6e',
      fillOpacity: opacity,
      color:       '#3ddc6e',
      weight:      0,
    }).addTo(map)

    circlesRef.current.push(dot)
  })

  // Glow ring on most recent 20
  points.slice(0, 20).forEach(p => {
    if (p.lat == null || p.lng == null) return

    const ring = L.circleMarker([p.lat, p.lng], {
      radius:      16,
      fillColor:   '#3ddc6e',
      fillOpacity: 0.04,
      color:       '#3ddc6e',
      weight:      0.5,
      opacity:     0.15,
    }).addTo(map)

    circlesRef.current.push(ring)
  })
}