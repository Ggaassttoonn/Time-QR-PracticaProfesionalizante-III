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
    const s = readSession()
    if (!s?.token && !s?.refreshToken) {
      setLoadingSession(false)
      return
    }
    try {
      const data = await fetchMe()
      const current = readSession()
      setUser(data.user)
      saveSession(
        current?.token ?? s.token,
        data.user,
        current?.refreshToken ?? s.refreshToken,
      )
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
      saveSession(data.token, data.user, data.refreshToken)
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

  async function loginWithGoogle(payload) {
    setSubmitting(true)
    setFormError('')
    try {
      const data = await loginWithGoogleBackend(payload)
      saveSession(data.token, data.user, data.refreshToken)
      setUser(data.user)
      return data.user
    } catch (err) {
      setFormError(err.message || 'Error al iniciar sesión con Google')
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

  const acceptSession = useCallback((token, loggedUser, refreshToken) => {
    if (!token || !loggedUser) return null
    saveSession(token, loggedUser, refreshToken)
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
