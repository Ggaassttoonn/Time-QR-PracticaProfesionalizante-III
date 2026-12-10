// =============================================================================
// ARCHIVO: frontend/public/sw.js
// FUNCION: Service Worker de la PWA Time QR. Precachea el shell HTML e iconos
// para soporte offline y gestiona cache de estaticos sin cachear llamadas /api.
// =============================================================================
const VERSION = 'v7'
const STATIC_CACHE = `timeqr-static-${VERSION}`
const RUNTIME_CACHE = `timeqr-runtime-${VERSION}`

// index.html es el shell de la SPA: debe poder servirse offline y como fallback.
const PRECACHE = ['/', '/index.html', '/manifest.webmanifest', '/favicon.svg', '/pwa/icon-192.png', '/pwa/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

function isHashedAsset(url) {
  // Vite emite /assets/<nombre>.<hash>.(js|css|...) -> inmutables por URL.
  return url.pathname.startsWith('/assets/')
}

function isStaticAsset(url) {
  return (
    isHashedAsset(url) ||
    url.pathname.startsWith('/pwa/') ||
    url.pathname.startsWith('/fonts/') ||
    /\.(?:css|js|woff2?|png|jpe?g|svg|webp|avif|gif|ico)$/i.test(url.pathname)
  )
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  if (request.method !== 'GET') return
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return

  // Navegación SPA: red primero para traer siempre el index.html actual (y así
  // los hashes correctos de JS/CSS). Si no hay red, fallback al shell cacheado.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone()
            caches.open(STATIC_CACHE).then((cache) => cache.put('/index.html', copy))
          }
          return response
        })
        .catch(() => caches.match('/index.html').then((cached) => cached || caches.match('/'))),
    )
    return
  }

  if (!isStaticAsset(url)) return

  // Assets con hash: cache-first (inmutables). Resto: red con fallback a caché.
  if (isHashedAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached
        return fetch(request).then((response) => {
          if (!response || response.status !== 200 || response.type !== 'basic') return response
          const copy = response.clone()
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy))
          return response
        })
      }),
    )
    return
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone()
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(() => caches.match(request)),
  )
})