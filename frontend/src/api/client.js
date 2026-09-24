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
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const res = await fetch(url, {
    ...options,
    headers,
  })

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    const message = data?.error || `Error ${res.status}`
    throw new Error(message)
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
