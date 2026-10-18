const API_BASE = '/api'

function getToken() {
  try {
    const session = localStorage.getItem('timeqr_session')
    return session ? JSON.parse(session).token : null
  } catch {
    return null
  }
}

export function saveSession(token, user) {
  localStorage.setItem(
    'timeqr_session',
    JSON.stringify({ token, user, savedAt: Date.now() }),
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

  const res = await fetch(url, {
    ...options,
    headers,
  })

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    const message = data?.error || `Error ${res.status}`
    const error = new Error(message)
    // Permite al caller distinguir 401/403/404/409, no solo mostrar message.
    error.status = res.status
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

export async function fetchMe() {
  return apiRequest('/auth/me')
}

export async function logoutBackend() {
  return apiRequest('/auth/logout', { method: 'POST' })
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
