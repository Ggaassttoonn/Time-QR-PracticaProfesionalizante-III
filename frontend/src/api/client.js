const API_BASE = '/api'

// Se dispara cuando el backend responde 401 con un token presente: la sesion
// vencio (o dejo de ser valida). App.jsx escucha este evento para limpiar la
// sesion y llevar al login en vez de dejar la app "logueada" pero rota.
export const AUTH_EXPIRED_EVENT = 'timeqr:unauthorized'

export function getToken() {
  try {
    const session = localStorage.getItem('timeqr_session')
    return session ? JSON.parse(session).token : null
  } catch {
    return null
  }
}

export function getRefreshToken() {
  try {
    const session = localStorage.getItem('timeqr_session')
    return session ? JSON.parse(session).refreshToken ?? null : null
  } catch {
    return null
  }
}

export function saveSession(token, user, refreshToken) {
  const prev = readSession()
  const resolvedRefreshToken =
    refreshToken !== undefined ? refreshToken : (prev?.refreshToken ?? null)
  const resolvedUser = user !== undefined ? user : (prev?.user ?? null)
  localStorage.setItem(
    'timeqr_session',
    JSON.stringify({
      token,
      refreshToken: resolvedRefreshToken,
      user: resolvedUser,
      savedAt: Date.now(),
    }),
  )
}

export function clearSession() {
  localStorage.removeItem('timeqr_session')
}

export function readSession() {
  try {
    const raw = localStorage.getItem('timeqr_session')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

let refreshInFlight = null

export async function refreshAccessToken() {
  if (refreshInFlight) return refreshInFlight
  const refreshToken = getRefreshToken()
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      })
      if (!res.ok) return null
      const data = await res.json().catch(() => null)
      if (!data?.token) return null
      saveSession(data.token, data.user, data.refreshToken)
      return data
    } catch {
      return null
    } finally {
      refreshInFlight = null
    }
  })()
  return refreshInFlight
}

export async function apiRequest(path, options = {}) {
  const url = `${API_BASE}${path}`
  const token = getToken()
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }
  if (isFormData) {
    delete headers['Content-Type']
  } else if (headers['Content-Type'] == null) {
    headers['Content-Type'] = 'application/json'
  }

  let res
  try {
    res = await fetch(url, {
      credentials: 'include',
      ...options,
      headers,
    })
  } catch {
    throw new Error(
      'No se pudo conectar con el servidor. Verificá que el backend esté corriendo y que no haya bloqueos de red/CORS.',
    )
  }

  const esAuthDirecto =
    path.startsWith('/auth/login') ||
    path.startsWith('/auth/register') ||
    path.startsWith('/auth/google') ||
    path.startsWith('/auth/refresh') ||
    path.startsWith('/auth/logout')

  if (
    res.status === 401 &&
    !esAuthDirecto &&
    !options._retried &&
    (token || getRefreshToken())
  ) {
    const refreshed = await refreshAccessToken()
    if (refreshed?.token) {
      return apiRequest(path, { ...options, _retried: true })
    }
  }

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    const message =
      res.status === 502
        ? 'El servidor no respondió correctamente (502). Reintentá en unos segundos.'
        : data?.error || `Error ${res.status}`
    const error = new Error(message)
    // Permite al caller distinguir 401/403/404/409, no solo mostrar message.
    error.status = res.status
    // Token vencido o invalido: limpiar la sesion y avisar a la app para que
    // vuelva al login. Se excluye /auth/login para no borrar la sesion cuando
    // el usuario simplemente se equivoca de contrasena.
    if (res.status === 401 && (token || getRefreshToken()) && !esAuthDirecto) {
      clearSession()
      try {
        window.dispatchEvent(
          new CustomEvent(AUTH_EXPIRED_EVENT, { detail: { message } }),
        )
      } catch {
        // window no disponible (SSR/tests): ignorar
      }
    }
    throw error
  }

  return data
}

export async function login(email, password) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export async function fetchGoogleAuthConfig() {
  return apiRequest('/auth/google/config')
}

export async function loginWithGoogle({ credential, accessToken }) {
  return apiRequest('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential, accessToken }),
  })
}

export async function fetchMe() {
  return apiRequest('/auth/me')
}

export async function logoutBackend() {
  const refreshToken = getRefreshToken()
  return apiRequest('/auth/logout', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  })
}

export async function fetchUsers() {
  return apiRequest('/usuarios')
}

export async function updateUserRol(id, rol) {
  return apiRequest(`/usuarios/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ rol }),
  })
}

export async function listEventos() {
  return apiRequest('/eventos')
}

export async function fetchEvento(id) {
  return apiRequest(`/eventos/${id}`)
}

export async function listEntradas({ eventoId, status } = {}) {
  const params = new URLSearchParams()
  if (eventoId) params.set('evento_id', eventoId)
  if (status) params.set('status', status)
  const qs = params.toString()
  return apiRequest(`/entradas${qs ? `?${qs}` : ''}`)
}

export async function createEntrada(eventoId) {
  return apiRequest(`/eventos/${eventoId}/entradas`, { method: 'POST' })
}

export async function crearPago(eventoId) {
  return apiRequest(`/eventos/${eventoId}/pagos`, { method: 'POST' })
}

export async function crearPagoCatering(cateringId) {
  return apiRequest(`/catering/${cateringId}/pagos`, { method: 'POST' })
}

export async function crearPagoEstacionamiento(estacionamientoId) {
  return apiRequest(`/estacionamientos/${estacionamientoId}/pagos`, { method: 'POST' })
}

// Cobra un pago pendiente con la tarjeta tokenizada por el formulario
// embebido de Mercado Pago (sin salir del sitio).
export async function procesarPagoTarjeta(pagoId, formData) {
  return apiRequest(`/pagos/${pagoId}/procesar`, {
    method: 'POST',
    body: JSON.stringify(formData),
  })
}

// Link del checkout de Mercado Pago limitado al dinero disponible en la
// cuenta del comprador (sin tarjeta).
export async function crearCheckoutDineroEnCuenta(pagoId) {
  return apiRequest(`/pagos/${pagoId}/checkout-cuenta`, { method: 'POST' })
}

// Tarjetas guardadas del usuario (solo marca y ultimos 4 digitos: los datos
// sensibles viven en Mercado Pago, nunca en nuestro backend).
export async function listarTarjetas() {
  return apiRequest('/pagos/tarjetas')
}

export async function eliminarTarjeta(cardId) {
  return apiRequest(`/pagos/tarjetas/${encodeURIComponent(cardId)}`, { method: 'DELETE' })
}

export async function obtenerPago(pagoId) {
  return apiRequest(`/pagos/${pagoId}`)
}

export async function fetchBilletera() {
  return apiRequest('/billetera')
}

export async function geocodeDireccion(query) {
  return apiRequest(`/geo/search?q=${encodeURIComponent(query)}`)
}

export async function fetchEntradaByToken(token) {
  return apiRequest(`/entrada/${token}`)
}

export async function fetchEntradaQr(token) {
  return apiRequest(`/entrada/${token}/qr`)
}

export async function usarEntrada(token) {
  return apiRequest(`/entrada/${token}/usar`, { method: 'POST' })
}

export async function expirarEntrada(token) {
  return apiRequest(`/entrada/${token}/expirar`, { method: 'POST' })
}

export async function cancelarEntrada(token) {
  return apiRequest(`/entrada/${token}/cancelar`, { method: 'POST' })
}

export async function cancelarPago(pagoId) {
  return apiRequest(`/pagos/${pagoId}/cancelar`, { method: 'POST' })
}

export async function createQrLoginSession() {
  return apiRequest('/qr-login', { method: 'POST' })
}

export async function pollQrLoginSession(id, token) {
  const params = new URLSearchParams()
  if (token) params.set('token', token)
  const qs = params.toString()
  return apiRequest(`/qr-login/${id}${qs ? `?${qs}` : ''}`)
}

export async function fetchQrLoginQr(id, token) {
  const params = new URLSearchParams()
  if (token) params.set('token', token)
  const qs = params.toString()
  return apiRequest(`/qr-login/${id}/qr${qs ? `?${qs}` : ''}`)
}

export async function approveQrLoginSession(id, token, authToken) {
  const jwt = authToken || getToken()
  return apiRequest(`/qr-login/${id}/approve`, {
    method: 'POST',
    headers: jwt ? { Authorization: `Bearer ${jwt}` } : {},
    body: JSON.stringify({ token, auth_token: jwt }),
  })
}

export async function fetchCateringQr(id) {
  return apiRequest(`/catering/${id}/qr`)
}

export async function validarCateringQr(id) {
  return apiRequest(`/catering/${id}/validar-qr`, { method: 'POST' })
}

export async function listEstacionamientos({ estado, search, eventoId } = {}) {
  const params = new URLSearchParams()
  if (estado) params.set('estado', estado)
  if (search) params.set('search', search)
  if (eventoId) params.set('evento_id', eventoId)
  const qs = params.toString()
  return apiRequest(`/estacionamientos${qs ? `?${qs}` : ''}`)
}

export async function listEstacionamientosByEvento(eventoId) {
  return apiRequest(`/eventos/${eventoId}/estacionamientos`)
}

export async function crearPagoLugarEstacionamiento(id, precio, estacionamientoId, eventoId, nombre) {
  return apiRequest(`/estacionamientos/lugares/${encodeURIComponent(id)}/pagos`, {
    method: 'POST',
    body: JSON.stringify({ precio, estacionamientoId, eventoId, nombre }),
  })
}

export async function createEstacionamiento(payload) {
  return apiRequest('/estacionamientos', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateEstacionamiento(id, payload) {
  return apiRequest(`/estacionamientos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function deleteEstacionamiento(id) {
  return apiRequest(`/estacionamientos/${id}`, { method: 'DELETE' })
}

export async function fetchEstacionamientoQr(id) {
  return apiRequest(`/estacionamientos/${id}/qr`)
}

export async function validarEstacionamientoQr(id, accion = 'ingreso') {
  return apiRequest(`/estacionamientos/${id}/validar-qr`, {
    method: 'POST',
    body: JSON.stringify({ accion }),
  })
}

export async function generarQrCustom(payload) {
  return apiRequest('/qr/generar', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function verificarCodigoQr(code) {
  return apiRequest('/qr/verificar', {
    method: 'POST',
    body: JSON.stringify({ code }),
  })
}

export async function escanearCodigoQr(code, accion) {
  return apiRequest('/qr/escanear', {
    method: 'POST',
    body: JSON.stringify(accion ? { code, accion } : { code }),
  })
}

export async function fetchEventoAccesos(eventoId) {
  return apiRequest(`/eventos/${eventoId}/accesos`)
}

export async function fetchEventoStats(eventoId) {
  return apiRequest(`/eventos/${eventoId}/stats`)
}

export async function listCatering({ eventoId, categoria } = {}) {
  const params = new URLSearchParams()
  if (eventoId) params.set('evento_id', eventoId)
  if (categoria) params.set('categoria', categoria)
  const qs = params.toString()
  return apiRequest(`/catering${qs ? `?${qs}` : ''}`)
}

export async function listCateringByEvento(eventoId) {
  return apiRequest(`/eventos/${eventoId}/catering`)
}

export async function createCatering(eventoId, payload) {
  return apiRequest(`/eventos/${eventoId}/catering`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateCatering(id, payload) {
  return apiRequest(`/catering/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function deleteCatering(id) {
  return apiRequest(`/catering/${id}`, { method: 'DELETE' })
}

export async function createEvento(payload) {
  return apiRequest('/eventos', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateEvento(id, payload) {
  return apiRequest(`/eventos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function deleteEvento(id) {
  return apiRequest(`/eventos/${id}`, { method: 'DELETE' })
}

export async function publicarEvento(id) {
  return apiRequest(`/eventos/${id}/publicar`, { method: 'POST' })
}

export async function uploadEventoImagen(id, file) {
  const formData = new FormData()
  formData.append('imagen', file)
  return apiRequest(`/eventos/${id}/imagen`, {
    method: 'POST',
    body: formData,
  })
}

export async function uploadEventoTicketImagen(id, file) {
  const formData = new FormData()
  formData.append('imagen', file)
  return apiRequest(`/eventos/${id}/ticket-imagen`, {
    method: 'POST',
    body: formData,
  })
}


export async function forgotPassword(email) {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export async function resetPassword(token, password) {
  return apiRequest('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  })
}

export async function register(email, password, nombre) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, nombre }),
  })
}
