/**
 * GrassFi Service Worker
 *
 * Strategy:
 *   - App shell (HTML, JS, CSS) → Cache First with network fallback
 *   - API / Supabase requests   → Network First with cache fallback
 *   - Images                   → Cache First (long TTL)
 *   - Push notifications       → Streak reminder at 20:00 local time
 */

const CACHE_VERSION  = 'grassfi-v1'
const STATIC_CACHE   = CACHE_VERSION + '-static'
const DYNAMIC_CACHE  = CACHE_VERSION + '-dynamic'
const IMAGE_CACHE    = CACHE_VERSION + '-images'

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/grass-icon.svg',
  '/grass-icon-192.svg',
  '/grass-icon-512.svg',
]

const NETWORK_FIRST_PATTERNS = [
  'supabase.co',
  'supabase.in',
  '/functions/v1/',
  'api.anthropic.com',
  'starknet-mainnet',
]

const IMAGE_PATTERNS = [
  'supabase.co/storage',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.heic',
]

// ── Install ────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[SW] Failed to cache some static assets:', err)
      })
    }).then(() => self.skipWaiting())
  )
})

// ── Activate ───────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter(name => name.startsWith('grassfi-') && name !== STATIC_CACHE && name !== DYNAMIC_CACHE && name !== IMAGE_CACHE)
          .map(name => {
            console.log('[SW] Deleting old cache:', name)
            return caches.delete(name)
          })
      )
    }).then(() => self.clients.claim())
  )
})

// ── Fetch ──────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = request.url

  // Skip non-GET and chrome-extension requests
  if (request.method !== 'GET') return
  if (url.startsWith('chrome-extension://')) return
  if (url.includes('hot-update')) return

  // Image caching strategy
  if (IMAGE_PATTERNS.some(p => url.includes(p))) {
    event.respondWith(imageCacheFirst(request))
    return
  }

  // Network-first for API calls
  if (NETWORK_FIRST_PATTERNS.some(p => url.includes(p))) {
    event.respondWith(networkFirst(request))
    return
  }

  // Cache-first for static assets
  event.respondWith(cacheFirst(request))
})

// ── Cache strategies ───────────────────────────────────────────

async function cacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) return cached

  try {
    const response = await fetch(request)
    if (response.ok) {
      const cache = await caches.open(STATIC_CACHE)
      cache.put(request, response.clone())
    }
    return response
  } catch {
    // Offline fallback — return cached index.html for navigation
    if (request.mode === 'navigate') {
      const fallback = await caches.match('/index.html')
      if (fallback) return fallback
    }
    return new Response('Offline', { status: 503 })
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request)
    if (response.ok) {
      const cache = await caches.open(DYNAMIC_CACHE)
      cache.put(request, response.clone())
    }
    return response
  } catch {
    const cached = await caches.match(request)
    if (cached) return cached
    return new Response(
      JSON.stringify({ error: 'Offline — cached data unavailable' }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}

async function imageCacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) return cached

  try {
    const response = await fetch(request)
    if (response.ok) {
      const cache = await caches.open(IMAGE_CACHE)
      cache.put(request, response.clone())
    }
    return response
  } catch {
    return new Response('', { status: 404 })
  }
}

// ── Push notifications ─────────────────────────────────────────
self.addEventListener('push', (event) => {
  if (!event.data) return

  let data = {}
  try {
    data = event.data.json()
  } catch {
    data = { title: 'GrassFi', body: event.data.text() }
  }

  const options = {
    body:    data.body    || 'Time to touch grass and protect your streak!',
    icon:    '/grass-icon-192.svg',
    badge:   '/grass-icon-192.svg',
    tag:     'grassfi-reminder',
    renotify: true,
    data:    { url: data.url || '/proof' },
    actions: [
      { action: 'proof',     title: 'Submit Proof' },
      { action: 'dashboard', title: 'Dashboard' },
    ],
    vibrate: [200, 100, 200],
  }

  event.waitUntil(
    self.registration.showNotification(
      data.title || 'Touch Grass Reminder',
      options
    )
  )
})

// ── Notification click ─────────────────────────────────────────
self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  let targetUrl = '/proof'

  if (event.action === 'dashboard') {
    targetUrl = '/dashboard'
  } else if (event.notification.data && event.notification.data.url) {
    targetUrl = event.notification.data.url
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Focus existing window if open
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl)
          return client.focus()
        }
      }
      // Open new window
      if (clients.openWindow) {
        return clients.openWindow(targetUrl)
      }
    })
  )
})

// ── Background sync ────────────────────────────────────────────
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-proofs') {
    event.waitUntil(syncPendingProofs())
  }
})

async function syncPendingProofs() {
  // Placeholder — in production this would retry failed proof submissions
  console.log('[SW] Background sync: checking pending proofs')
}