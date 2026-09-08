import { useCallback, useEffect, useState } from 'react'
import QRCode from 'qrcode'
import './App.css'

const PANEL_IMAGE = '/Diseños/Captura de pantalla 2026-09-08 192032.png'

function getEntradaTokenFromPath() {
  const match = window.location.pathname.match(/^\/entrada\/([^/]+)\/?$/)
  return match ? match[1] : null
}

function App() {
  const [loggedIn, setLoggedIn] = useState(null)
  const [email, setEmail] = useState(() => localStorage.getItem('timeqr_email') ?? '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(() => Boolean(localStorage.getItem('timeqr_email')))
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [entrada, setEntrada] = useState(null)
  const [entradaUrl, setEntradaUrl] = useState('')
  const [entradaQr, setEntradaQr] = useState(null)
  const [entradaBusy, setEntradaBusy] = useState(false)

  async function handleGenerateEntrada() {
    setEntradaBusy(true)
    setEntradaQr(null)
    setEntradaUrl('')
    try {
      const res = await fetch('/api/entrada', { method: 'POST' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      const url = `${window.location.origin}/entrada/${data.token}`
      const qr = await QRCode.toDataURL(url, {
        width: 340,
        margin: 1,
        color: { dark: '#1f4638', light: '#ffffff' },
      })
      setEntrada(data)
      setEntradaUrl(url)
      setEntradaQr(qr)
    } catch {
      setEntradaUrl('')
      setEntradaQr(null)
    } finally {
      setEntradaBusy(false)
    }
  }

  async function performLogin(emailValue, passwordValue) {
    setFormError('')
    if (!emailValue.trim() || !passwordValue) {
      setFormError('Ingresá tu email y tu contraseña.')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailValue, password: passwordValue }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'No se pudo iniciar sesion')
      if (remember) {
        localStorage.setItem('timeqr_email', emailValue.trim())
      } else {
        localStorage.removeItem('timeqr_email')
      }
      setLoggedIn(data.user)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleFormSubmit(event) {
    event.preventDefault()
    await performLogin(email, password)
  }

  function handleLogout() {
    setLoggedIn(null)
    setPassword('')
    if (!remember) setEmail('')
  }

  const entranceToken = getEntradaTokenFromPath()

  if (entranceToken) {
    return <EntranceView token={entranceToken} />
  }

  if (loggedIn) {
    return (
      <main className="login-wrap">
        <div className="login-card">
          <section className="form-side">
            <header className="brand">
              <span className="brand-mark" aria-hidden="true">
                QR
              </span>
              <span className="brand-name">Time QR</span>
            </header>

            <div className="form-heading">
              <h1>¡Hola, {loggedIn.name ?? loggedIn.email}!</h1>
              <p>Sesión iniciada correctamente.</p>
            </div>

            <div className="demo-hint" style={{ margin: 'auto 0 28px' }}>
              {entrada
                ? `${entrada.eventName} — estado: ${entrada.status}`
                : 'Generá una entrada para ver cómo funciona el QR.'}
            </div>

            <button className="btn btn-ghost" onClick={handleLogout}>
              Cerrar sesión
            </button>
          </section>

          <aside className="qr-side">
            <span className="qr-deco qr-deco-1" aria-hidden="true" />
            <span className="qr-deco qr-deco-2" aria-hidden="true" />
            <span className="qr-deco qr-deco-3" aria-hidden="true" />

            <div className="qr-copy">
              <h2>Tu entrada</h2>
              <p>Escaneá el código para verificar tu acceso al evento.</p>
            </div>

            <div className="qr-box" style={{ width: 300, height: 300 }}>
              {entradaQr ? (
                <img src={entradaQr} alt="Código QR de tu entrada" />
              ) : (
                <button
                  className="btn btn-primary"
                  onClick={handleGenerateEntrada}
                  disabled={entradaBusy}
                >
                  {entradaBusy ? 'Generando…' : 'Generar mi entrada'}
                </button>
              )}
            </div>

            {entradaQr && (
              <p
                style={{
                  fontSize: 12,
                  wordBreak: 'break-all',
                  color: 'var(--text-soft)',
                  maxWidth: 260,
                }}
              >
                {entradaUrl}
              </p>
            )}
          </aside>
        </div>
      </main>
    )
  }

  return (
    <main className="login-wrap">
      <div className="login-card">
        <section className="form-side">
          <header className="brand">
            <span className="brand-mark" aria-hidden="true">
              QR
            </span>
            <span className="brand-name">Time QR</span>
          </header>

          <div className="form-heading">
            <h1>Iniciar sesión</h1>
            <p>Bienvenido de nuevo. Ingresá tus datos para continuar.</p>
          </div>

          <form className="login-form" onSubmit={handleFormSubmit} noValidate>
            <label className="field">
              <span className="field-label">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@email.com"
                autoComplete="email"
              />
            </label>

            <label className="field">
              <span className="field-label">Contraseña</span>
              <div className="password-input">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? (
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  ) : (
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  )}
                </button>
              </div>
            </label>

            <div className="form-row">
              <label className="remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>Recordarme</span>
              </label>
              <a href="#" onClick={(e) => e.preventDefault()}>
                ¿Olvidaste tu contraseña?
              </a>
            </div>

            {formError && <p className="form-error">{formError}</p>}

            <button className="btn btn-primary" type="submit" disabled={submitting}>
              {submitting ? 'Ingresando…' : 'Iniciar sesión'}
            </button>
          </form>

          <div className="divider">
            <span>o</span>
          </div>

          <p className="signup">
            ¿No tenés cuenta?{' '}
            <a href="#" onClick={(e) => e.preventDefault()}>
              Registrate gratis
            </a>
          </p>
        </section>

        <aside className="qr-side">
          <img
            className="panel-image"
            src={PANEL_IMAGE}
            alt="Diseño de pantalla de inicio de sesión"
          />
        </aside>
      </div>
    </main>
  )
}

export default App

function EntranceView({ token }) {
  const [status, setStatus] = useState('loading')
  const [entrada, setEntrada] = useState(null)
  const [using, setUsing] = useState(false)

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const res = await fetch(`/api/entrada/${token}`)
      if (res.status === 404) {
        setEntrada(null)
        setStatus('no-existe')
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setEntrada(data)
      setStatus(data.status)
    } catch {
      setStatus('error')
    }
  }, [token])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    load()
  }, [load])

  async function handleUsar() {
    setUsing(true)
    try {
      const res = await fetch(`/api/entrada/${token}/usar`, { method: 'POST' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setEntrada(data)
      setStatus(data.status)
    } catch {
      setStatus('error')
    } finally {
      setUsing(false)
    }
  }

  const copy = {
    loading: { title: 'Verificando entrada…', dot: 'var(--text-soft)' },
    'no-existe': { title: 'Entrada inválida', dot: 'var(--danger)' },
    expirada: { title: 'Entrada expirada', dot: 'var(--danger)' },
    usada: { title: 'Esta entrada ya fue usada', dot: '#d98e04' },
    valida: { title: 'Entrada válida', dot: 'var(--ok)' },
    error: { title: 'Sin conexión con el servidor', dot: 'var(--danger)' },
  }[status]

  return (
    <main className="welcome">
      <div className="welcome-card">
        <span className="welcome-check" style={{ background: copy.dot, color: '#fff' }}>
          {status === 'valida' ? '✓' : '!'}
        </span>
        <h1>{copy.title}</h1>
        <p>{entrada ? entrada.eventName : 'Escaneá este código contra una entrada real.'}</p>

        {status === 'valida' && (
          <button className="btn btn-primary" onClick={handleUsar} disabled={using} style={{ width: '100%' }}>
            {using ? 'Confirmando…' : 'Marcar como usada'}
          </button>
        )}

        <a
          href="/"
          onClick={(e) => {
            e.preventDefault()
            window.history.replaceState(null, '', '/')
            window.location.reload()
          }}
          style={{ display: 'inline-block', marginTop: 22, fontSize: 14 }}
        >
          Volver al inicio
        </a>
      </div>
    </main>
  )
}