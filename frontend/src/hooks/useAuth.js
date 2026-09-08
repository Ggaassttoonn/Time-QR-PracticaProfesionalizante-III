import { useState } from 'react'

const SESSION_KEY = 'timeqr_session'
const EMAIL_KEY = 'timeqr_email'

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default function useAuth() {
  const [user, setUser] = useState(readSession)
  const [email, setEmail] = useState(() => localStorage.getItem(EMAIL_KEY) ?? '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(() => Boolean(localStorage.getItem(EMAIL_KEY)))
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function login(emailValue) {
    setSubmitting(true)
    setFormError('')
    const userEmail = (emailValue ?? '').trim() || 'demo@timeqr.app'
    const nextUser = { email: userEmail, name: userEmail.split('@')[0] }
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextUser))
    if (remember) {
      localStorage.setItem(EMAIL_KEY, userEmail)
    } else {
      localStorage.removeItem(EMAIL_KEY)
    }
    setUser(nextUser)
    setSubmitting(false)
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
    setPassword('')
    if (!remember) setEmail('')
  }

  return {
    user,
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    remember,
    setRemember,
    formError,
    submitting,
    login,
    logout,
  }
}