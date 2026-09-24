import { useState, useCallback } from 'react'
import {
  readSession,
  saveSession,
  clearSession,
  login as loginBackend,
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
    if (!s?.token) {
      setLoadingSession(false)
      return
    }
    try {
      const data = await fetchMe()
      setUser(data.user)
      saveSession(s.token, data.user)
    } catch {
      clearSession()
      setUser(null)
    } finally {
      setLoadingSession(false)
    }
  }, [])

  async function login(emailValue) {
    setSubmitting(true)
    setFormError('')
    try {
      const userEmail = (emailValue ?? '').trim() || 'demo@timeqr.app'
      const userPassword = password || 'demo123'
      const data = await loginBackend(userEmail, userPassword)
      saveSession(data.token, data.user)
      setUser(data.user)
      if (remember) {
        localStorage.setItem(EMAIL_KEY, userEmail)
      } else {
        localStorage.removeItem(EMAIL_KEY)
      }
    } catch (err) {
      setFormError(err.message || 'Error al iniciar sesion')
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
    logout,
    refreshSession,
  }
}
