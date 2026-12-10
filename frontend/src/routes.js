// =============================================================================
// ARCHIVO: frontend/src/routes.js
// FUNCION: Enrutador del Frontend (SPA). Traduce window.location.pathname y search
// al nombre de la vista que App.jsx debe mostrar (/dashboard, /billetera, /catering,
// /estacionamientos, /calendario, /usuarios, /entrada/:token, /qr-login/:id, /checkout/*).
// =============================================================================
// Mapeo de la URL actual a la vista que debe mostrarse. Es una funcion pura
// sobre window.location: se testea sin montar la app.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function getEntradaTokenFromPath(pathname) {
  const match = pathname.match(/^\/entrada\/([^/]+)/)
  return match ? match[1] : null
}

function getQrLoginParamsFromUrl(pathname, search) {
  const match = pathname.match(/^\/qr-login\/([^/]+)/)
  if (!match) return null
  const params = new URLSearchParams(search)
  return {
    id: match[1],
    token: params.get('token') ?? '',
  }
}

function getCheckoutStatusFromPath(pathname) {
  const match = pathname.match(/^\/checkout\/(success|failure|pending)/)
  return match ? match[1] : null
}

// Los estacionamientos se comparten como /estacionamientos/<id> (el QR de la
// playa). La vista es la de estacionamientos: exige sesion como cualquier otra.
function esRutaEstacionamientoPorId(pathname) {
  const match = pathname.match(/^\/estacionamientos\/([^/]+)\/?$/)
  return Boolean(match && UUID_RE.test(match[1]))
}

const RUTAS_SIMPLES = {
  '/dashboard': 'dashboard',
  '/catering': 'catering',
  '/billetera': 'billetera',
  '/entradas': 'billetera',
  '/estacionamientos': 'estacionamientos',
  '/calendario': 'calendario',
  '/usuarios': 'usuarios',
}

export function getRoute(pathname = window.location.pathname, search = window.location.search) {
  const token = getEntradaTokenFromPath(pathname)
  if (token) return { name: 'entrada', extra: token }
  const checkoutStatus = getCheckoutStatusFromPath(pathname)
  if (checkoutStatus) return { name: 'checkout-result', extra: checkoutStatus }
  const qrParams = getQrLoginParamsFromUrl(pathname, search)
  if (qrParams) return { name: 'qr-login', extra: qrParams }
  if (esRutaEstacionamientoPorId(pathname)) return { name: 'estacionamientos' }
  const simple = RUTAS_SIMPLES[pathname]
  if (simple) return { name: simple }
  return { name: 'login' }
}
