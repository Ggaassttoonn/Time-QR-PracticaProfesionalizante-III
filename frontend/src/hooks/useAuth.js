// =============================================================================
// ARCHIVO: frontend/src/hooks/useAuth.js
// FUNCION: Hook de estado de autenticacion del usuario en React.
// Gestiona login por email/clave, login con Google, restauracion de sesion (/api/auth/me),
// logout y errores de formulario.
// =============================================================================
import { useState, useCallback } from 'react'
import {
  readSession,
  saveSession,
  clearSession,
  login as loginBackend,
  loginWithGoogle as loginWithGoogleBackend,
  fetchMe,
  logoutBackend,
} from '../api/client'

const EMAIL_KEY = 'timeqr_email'

export default function useAuth() {
  const session = readSession()
  const [user, setUser] = useState(session?.user ?? null)
  const [email, setEmail] = useState(() => localStorage.getItem(EMAIL_KEY) ?? '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(() => Boolean(localStorage.getItem(EMAIL_KEY)))
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loadingSession, setLoadingSession] = useState(true)

  const refreshSession = useCallback(async () => {
    try {
      const data = await fetchMe()
      setUser(data.user)
      saveSession(data.user)
    } catch {
      clearSession()
      setUser(null)
    } finally {
      setLoadingSession(false)
    }
  }, [])

  // Devuelve el usuario logueado (o null si fallo) para que el caller
  // pueda navegar sin depender del estado stale del closure.
  async function login(emailValue) {
    const userEmail = (emailValue ?? '').trim()
    const userPassword = password
    if (!userEmail || !userPassword) {
      setFormError('Completá email y contraseña')
      return null
    }
    setSubmitting(true)
    setFormError('')
    try {
      const data = await loginBackend(userEmail, userPassword)
      saveSession(data.user)
      setUser(data.user)
      if (remember) {
        localStorage.setItem(EMAIL_KEY, userEmail)
      } else {
        localStorage.removeItem(EMAIL_KEY)
      }
      return data.user
    } catch (err) {
      setFormError(err.message || 'Error al iniciar sesion')
      return null
    } finally {
      setSubmitting(false)
    }
  }

  // onError permite al caller mostrar el motivo en otra pantalla (por ejemplo
  // el formulario de registro, que no renderiza formError).
  async function loginWithGoogle(payload, { onError } = {}) {
    setSubmitting(true)
    setFormError('')
    try {
      const data = await loginWithGoogleBackend(payload)
      saveSession(data.user)
      setUser(data.user)
      return data.user
    } catch (err) {
      const message = err.message || 'Error al iniciar sesión con Google'
      setFormError(message)
      onError?.(message)
      return null
    } finally {
      setSubmitting(false)
    }
  }

  async function logout() {
    try {
      await logoutBackend()
    } catch {
      // ignorar errores de red
    }
    clearSession()
    setUser(null)
    setPassword('')
    if (!remember) setEmail('')
  }

  const acceptSession = useCallback((loggedUser) => {
    if (!loggedUser) return null
    saveSession(loggedUser)
    setUser(loggedUser)
    return loggedUser
  }, [])

  return {
    user,
    setUser,
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    remember,
    setRemember,
    formError,
    setFormError,
    submitting,
    loadingSession,
    login,
    loginWithGoogle,
    logout,
    refreshSession,
    acceptSession,
  }
}
